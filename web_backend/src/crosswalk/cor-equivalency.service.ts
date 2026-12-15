import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Document } from '../document/document.entity';
import { User } from '../user/user.entity';
import { crosswalkException } from './crosswalk.errors';
import {
  CorEquivalencyOverviewDto,
  CorEquivalencySlotDto,
  CreateCorEquivalencyDocumentDto,
  CorEquivalencyDocumentResponseDto,
  UpdateCorEquivalencyDocumentDto,
} from './dtos';
import {
  CorEquivalencyDocument,
  CorEquivalencyDocumentKind,
} from './entities/cor-equivalency-document.entity';

export type CorEquivalencySlotStatus =
  | 'complete'
  | 'missing'
  | 'expired'
  | 'not_ontario';

@Injectable()
export class CorEquivalencyService {
  constructor(
    @InjectRepository(CorEquivalencyDocument)
    private readonly repository: Repository<CorEquivalencyDocument>,
    @InjectRepository(Document)
    private readonly documentRepository: Repository<Document>,
  ) {}

  async overview(now = Date.now()): Promise<CorEquivalencyOverviewDto> {
    const slots: CorEquivalencySlotDto[] = [];
    for (const kind of [
      CorEquivalencyDocumentKind.ISO_CERTIFICATE,
      CorEquivalencyDocumentKind.CB_AUDIT_REPORT,
    ]) {
      const doc = await this.repository.findOne({
        where: { kind, deleted: false },
        relations: ['document'],
        order: { updatedAt: 'DESC' },
      });
      slots.push({
        kind,
        status: this.slotStatus(kind, doc, now),
        document: doc ? this.toDto(doc) : null,
      });
    }
    return { slots };
  }

  slotStatus(
    kind: CorEquivalencyDocumentKind,
    doc: CorEquivalencyDocument | null,
    now: number,
  ): CorEquivalencySlotStatus {
    if (!doc) {
      return 'missing';
    }
    if (
      kind === CorEquivalencyDocumentKind.ISO_CERTIFICATE &&
      doc.expiresOn != null &&
      doc.expiresOn < now
    ) {
      return 'expired';
    }
    if (
      kind === CorEquivalencyDocumentKind.CB_AUDIT_REPORT &&
      !doc.coversOntario
    ) {
      return 'not_ontario';
    }
    return 'complete';
  }

  async create(
    dto: CreateCorEquivalencyDocumentDto,
    user: User,
  ): Promise<CorEquivalencyDocumentResponseDto> {
    await this.requireDocument(dto.documentId);
    const existing = await this.repository.findOne({
      where: { kind: dto.kind, deleted: false },
    });
    if (existing) {
      crosswalkException('CROSSWALK_015');
    }
    const now = Date.now();
    const row = this.repository.create({
      id: uuidv4(),
      kind: dto.kind,
      documentId: dto.documentId,
      coversOntario: dto.coversOntario ?? false,
      issuedOn: dto.issuedOn ?? null,
      expiresOn: dto.expiresOn ?? null,
      note: dto.note ?? null,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.repository.save(row);
    const saved = await this.repository.findOne({
      where: { id: row.id },
      relations: ['document'],
    });
    return this.toDto(saved!);
  }

  async update(
    id: string,
    dto: UpdateCorEquivalencyDocumentDto,
  ): Promise<CorEquivalencyDocumentResponseDto> {
    const row = await this.requireRow(id);
    if (dto.documentId !== undefined) {
      await this.requireDocument(dto.documentId);
      row.documentId = dto.documentId;
    }
    if (dto.coversOntario !== undefined) {
      row.coversOntario = dto.coversOntario;
    }
    if (dto.issuedOn !== undefined) {
      row.issuedOn = dto.issuedOn;
    }
    if (dto.expiresOn !== undefined) {
      row.expiresOn = dto.expiresOn;
    }
    if (dto.note !== undefined) {
      row.note = dto.note;
    }
    row.updatedAt = Date.now();
    await this.repository.save(row);
    const saved = await this.repository.findOne({
      where: { id },
      relations: ['document'],
    });
    return this.toDto(saved!);
  }

  async remove(id: string): Promise<void> {
    const row = await this.requireRow(id);
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.repository.save(row);
  }

  private async requireRow(id: string): Promise<CorEquivalencyDocument> {
    const row = await this.repository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      crosswalkException('CROSSWALK_013');
    }
    return row!;
  }

  private async requireDocument(documentId: string): Promise<Document> {
    const doc = await this.documentRepository.findOne({
      where: { id: documentId, deleted: false },
    });
    if (!doc) {
      crosswalkException('CROSSWALK_014');
    }
    return doc!;
  }

  private toDto(row: CorEquivalencyDocument): CorEquivalencyDocumentResponseDto {
    return {
      id: row.id,
      kind: row.kind,
      documentId: row.documentId,
      documentTitle: row.document?.title ?? '',
      coversOntario: row.coversOntario,
      issuedOn: row.issuedOn,
      expiresOn: row.expiresOn,
      note: row.note,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}