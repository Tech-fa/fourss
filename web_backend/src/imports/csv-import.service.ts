import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { UploadPolicy } from '../common/upload-policy';
import { PermissionService } from '../permissions/permission.service';
import { importsPermission } from '../permissions/permissions';
import { ImportBatch } from './import-batch.entity';
import {
  ImportKindDef,
  ImportKindRegistry,
  ImportRowResult,
} from './import-kind.registry';
import { IMPORT_MAX_BYTES, parseCsvForKind } from './csv-parse';
import { importHttpError } from './imports.errors';
import type { ImportBatchResponseDto, ImportCommitResultDto } from './dtos';

export const BATCH_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class CsvImportService {
  private readonly logger = new Logger(CsvImportService.name);

  constructor(
    private readonly registry: ImportKindRegistry,
    private readonly permissionService: PermissionService,
    private readonly dataSource: DataSource,
    @InjectRepository(ImportBatch)
    private readonly batchRepository: Repository<ImportBatch>,
  ) {}

  listKinds(): { kinds: ImportKindDef[] } {
    return { kinds: this.registry.list() };
  }

  buildTemplate(kind: string): { fileName: string; csv: string } {
    const def = this.requireKind(kind);
    const headers = def.columns.map((c) => c.name);
    const escape = (value: string) => {
      const needsQuote = /[",\n\r;]/.test(value);
      const safe = value.replace(/"/g, '""');
      return needsQuote ? `"${safe}"` : safe;
    };
    const exampleRow = def.columns.map((col) =>
      escape(def.example[col.name] ?? ''),
    );
    const csv = [headers.join(','), exampleRow.join(',')].join('\n');
    return { fileName: `${def.kind}-template.csv`, csv };
  }

  async assertKindPermission(
    user: { id: string },
    def: ImportKindDef,
    mode: 'read' | 'write',
  ): Promise<void> {
    const importsActions = mode === 'read' ? ['read'] : ['create'];
    const base = await this.permissionService.hasPermissions(
      user,
      importsPermission.subject,
      importsActions,
    );
    if (!base.hasPermission) {
      throw new ForbiddenException();
    }
    const kindActions =
      mode === 'read'
        ? ['read']
        : ['create', 'update'].filter((a) =>
            def.permission.actions.includes(a),
          );
    const kindPerm = await this.permissionService.hasPermissions(
      user,
      def.permission.subject,
      kindActions,
    );
    if (!kindPerm.hasPermission) {
      throw new ForbiddenException();
    }
  }

  async preview(
    kind: string,
    file: { buffer: Buffer; originalname: string; mimetype?: string },
    user: { id: string; teamIds?: number[] },
  ): Promise<ImportBatchResponseDto> {
    const def = this.requireKind(kind);
    await this.assertKindPermission(user, def, 'write');
    await this.expireStaleBatches();

    try {
      await UploadPolicy.check({
        originalName: file.originalname,
        declaredMime: file.mimetype ?? null,
        bytes: file.buffer,
      });
    } catch {
      throw new BadRequestException(importHttpError('IMPORT_012'));
    }

    if (file.buffer.byteLength > IMPORT_MAX_BYTES) {
      throw new BadRequestException(importHttpError('IMPORT_002'));
    }

    const parsed = await parseCsvForKind(file.buffer, def.columns);
    const rowResults: ImportRowResult[] = parsed.map((data, index) => ({
      row: index + 1,
      data,
      errors: [],
    }));
    const validated = await def.validate(rowResults, {
      actorId: user.id,
      teamIds: user.teamIds ?? [],
    });
    const errorCount = validated.reduce((n, r) => n + r.errors.length, 0);
    const now = Date.now();
    const batch: ImportBatch = {
      id: uuidv4(),
      kind: def.kind,
      status: 'preview',
      fileName: file.originalname.slice(0, 255) || 'import.csv',
      rowCount: validated.length,
      errorCount,
      rows: validated,
      summary: null,
      createdById: user.id,
      createdAt: now,
      committedAt: null,
      expiresAt: now + BATCH_TTL_MS,
    };
    await this.batchRepository.save(batch);
    return this.toBatchDto(batch);
  }

  async getBatch(
    id: string,
    user: { id: string },
    mode: 'read' | 'write' = 'read',
  ): Promise<ImportBatchResponseDto> {
    await this.expireStaleBatches();
    const batch = await this.batchRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException(importHttpError('IMPORT_007'));
    }
    const def = this.requireKind(batch.kind);
    await this.assertKindPermission(user, def, mode);
    if (batch.status === 'preview' && batch.expiresAt <= Date.now()) {
      batch.status = 'expired';
      await this.batchRepository.save(batch);
    }
    return this.toBatchDto(batch);
  }

  async commit(
    id: string,
    user: { id: string },
  ): Promise<ImportCommitResultDto> {
    await this.expireStaleBatches();
    const batch = await this.batchRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException(importHttpError('IMPORT_007'));
    }
    const def = this.requireKind(batch.kind);
    await this.assertKindPermission(user, def, 'write');

    if (batch.createdById !== user.id) {
      throw new BadRequestException(importHttpError('IMPORT_011'));
    }
    if (batch.status === 'committed') {
      throw new BadRequestException(importHttpError('IMPORT_008'));
    }
    if (batch.status !== 'preview') {
      throw new BadRequestException(importHttpError('IMPORT_008'));
    }
    if (batch.expiresAt <= Date.now()) {
      batch.status = 'expired';
      await this.batchRepository.save(batch);
      throw new BadRequestException(importHttpError('IMPORT_009'));
    }
    if (batch.errorCount > 0) {
      throw new BadRequestException(importHttpError('IMPORT_010'));
    }

    const revalidated = await def.validate(batch.rows, {
      actorId: user.id,
      teamIds: [],
    });
    const errors = revalidated.reduce((n, r) => n + r.errors.length, 0);
    if (errors > 0) {
      batch.rows = revalidated;
      batch.errorCount = errors;
      await this.batchRepository.save(batch);
      throw new BadRequestException(importHttpError('IMPORT_010'));
    }

    let outcome;
    await this.dataSource.transaction(async (manager) => {
      outcome = await def.commit(revalidated, manager, user);
    });

    const summary = {
      created: outcome!.created,
      updated: outcome!.updated,
      unchanged: outcome!.unchanged,
    };
    const now = Date.now();
    batch.status = 'committed';
    batch.summary = summary;
    batch.committedAt = now;
    batch.rows = revalidated;
    await this.batchRepository.save(batch);

    if (def.afterCommit) {
      await def.afterCommit(summary, user, outcome!.pending);
    }

    return {
      id: batch.id,
      status: 'committed',
      summary,
      committedAt: now,
    };
  }

  async discard(id: string, user: { id: string }): Promise<{ id: string }> {
    await this.expireStaleBatches();
    const batch = await this.batchRepository.findOne({ where: { id } });
    if (!batch) {
      throw new NotFoundException(importHttpError('IMPORT_007'));
    }
    const def = this.requireKind(batch.kind);
    await this.assertKindPermission(user, def, 'write');
    if (batch.createdById !== user.id) {
      throw new BadRequestException(importHttpError('IMPORT_011'));
    }
    if (batch.status !== 'preview') {
      throw new BadRequestException(importHttpError('IMPORT_008'));
    }
    batch.status = 'discarded';
    await this.batchRepository.save(batch);
    return { id };
  }

  private requireKind(kind: string): ImportKindDef {
    const def = this.registry.get(kind);
    if (!def) {
      throw new NotFoundException(importHttpError('IMPORT_001'));
    }
    return def;
  }

  private async expireStaleBatches(): Promise<void> {
    const now = Date.now();
    await this.batchRepository
      .createQueryBuilder()
      .update(ImportBatch)
      .set({ status: 'expired' })
      .where('status = :status', { status: 'preview' })
      .andWhere('expires_at <= :now', { now })
      .execute();
  }

  private toBatchDto(batch: ImportBatch): ImportBatchResponseDto {
    return {
      id: batch.id,
      kind: batch.kind,
      status: batch.status,
      fileName: batch.fileName,
      rowCount: batch.rowCount,
      errorCount: batch.errorCount,
      rows: batch.rows,
      summary: batch.summary,
      createdById: batch.createdById,
      createdAt: batch.createdAt,
      committedAt: batch.committedAt,
      expiresAt: batch.expiresAt,
    };
  }
}