import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { File } from '../common/file.entity';
import { LocalFileService } from '../common/local-file.service';
import { Hazard } from '../hazard/entities/hazard.entity';
import { ReminderRule } from '../reminders/reminder-rule.entity';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { User } from '../user/user.entity';
import { PurgeLog } from './purge-log.entity';
import { purgeException } from './purge.errors';
import { PurgeRegistry } from './purge.registry';

export type PurgeGuard = {
  name: string;
  blockedIds: (type: string, ids: string[]) => Promise<Map<string, string>>;
};

export type PurgeRowResult = {
  id: string;
  status: 'purged' | 'blocked' | 'not_deleted' | 'not_found';
  reasonKey?: string;
};

@Injectable()
export class PurgeService {
  private readonly logger = new Logger(PurgeService.name);
  private readonly guards: PurgeGuard[] = [];

  constructor(
    private readonly dataSource: DataSource,
    private readonly files: LocalFileService,
    @InjectRepository(PurgeLog)
    private readonly purgeLog: Repository<PurgeLog>,
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>,
  ) {}

  registerGuard(guard: PurgeGuard): void {
    this.guards.push(guard);
  }

  listTypes() {
    return PurgeRegistry.types().map((def) => ({
      type: def.type,
      labelKey: def.labelKey,
      permissionSubject: def.permissionSubject,
    }));
  }

  async listDeleted(
    type: string,
    query: { page: number; perPage: number; search?: string },
  ) {
    const def = PurgeRegistry.get(type);
    if (!def) {
      throw purgeException('PURGE_001');
    }
    return def.listDeleted(query);
  }

  async listLog(query: { page: number; perPage: number }) {
    const [items, total] = await this.purgeLog.findAndCount({
      order: { purgedAt: 'DESC' },
      skip: (query.page - 1) * query.perPage,
      take: query.perPage,
    });
    return { items, total };
  }

  async purgeRecords(
    type: string,
    ids: string[],
    reason: string,
    user: User,
  ): Promise<PurgeRowResult[]> {
    const def = PurgeRegistry.get(type);
    if (!def) {
      throw purgeException('PURGE_001');
    }
    if (!reason?.trim()) {
      throw purgeException('PURGE_002');
    }
    if (!ids?.length) {
      throw purgeException('PURGE_003');
    }

    const uniqueIds = [...new Set(ids)];
    const blocked = new Map<string, string>();
    for (const guard of this.guards) {
      const guardBlocked = await guard.blockedIds(type, uniqueIds);
      for (const [id, key] of guardBlocked.entries()) {
        blocked.set(id, key);
      }
    }

    const results: PurgeRowResult[] = [];

    for (const id of uniqueIds) {
      if (blocked.has(id)) {
        results.push({
          id,
          status: 'blocked',
          reasonKey: blocked.get(id),
        });
        continue;
      }

      const softDeleted = await def.isSoftDeleted(id);
      if (!softDeleted) {
        const exists = await this.recordExists(type, id);
        results.push({
          id,
          status: exists ? 'not_deleted' : 'not_found',
        });
        continue;
      }

      try {
        await this.purgeOne(def.type, id, reason.trim(), user);
        results.push({ id, status: 'purged' });
      } catch (error) {
        this.logger.error(`Purge failed for ${type} ${id}`, error);
        throw error;
      }
    }

    return results;
  }

  private async recordExists(type: string, id: string): Promise<boolean> {
    const def = PurgeRegistry.get(type);
    if (!def) return false;
    const deleted = await def.isSoftDeleted(id);
    if (deleted) return true;
    if (type === 'hazards') {
      return !!(await this.dataSource.getRepository(Hazard).findOne({ where: { id } }));
    }
    if (type === 'risk_assessments') {
      return !!(await this.dataSource
        .getRepository(RiskAssessment)
        .findOne({ where: { id } }));
    }
    if (type === 'reminder_rules') {
      return !!(await this.dataSource
        .getRepository(ReminderRule)
        .findOne({ where: { id } }));
    }
    return false;
  }

  private async purgeOne(
    type: string,
    id: string,
    reason: string,
    user: User,
  ): Promise<void> {
    const def = PurgeRegistry.get(type);
    if (!def) {
      throw purgeException('PURGE_001');
    }

    let files: string[] = [];
    let title = id;
  let filesRemoved = 0;

    await this.dataSource.transaction(async (manager) => {
      const outcome = await def.purge([id], manager);
      files = outcome.files;
      title = outcome.titles.get(id) ?? title;
    });

    for (const fileKey of files) {
      try {
        await this.files.deleteFile(fileKey);
        await this.fileRepository.delete({ fileUrl: fileKey });
        filesRemoved += 1;
      } catch (error) {
        this.logger.warn(`Failed to delete file ${fileKey}`, error);
      }
    }

    await this.purgeLog.save({
      id: uuidv4(),
      recordType: type,
      recordId: id,
      titleSnapshot: title.slice(0, 500),
      reason,
      purgedBy: user,
      purgedById: user.id,
      purgedAt: Date.now(),
      filesRemoved,
    });
  }
}