import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Like, Repository } from 'typeorm';
import { ReminderRule } from '../../reminders/reminder-rule.entity';
import { remindersPermission } from '../../permissions/permissions';
import { PurgeRegistry } from '../purge.registry';

@Injectable()
export class ReminderRulePurgeDefinition implements OnModuleInit {
  readonly type = 'reminder_rules';

  constructor(
    @InjectRepository(ReminderRule)
    private readonly rules: Repository<ReminderRule>,
  ) {}

  onModuleInit(): void {
    PurgeRegistry.register({
      type: this.type,
      labelKey: 'purge.types.reminder_rules',
      permissionSubject: remindersPermission.subject,
      listDeleted: (query) => this.listDeleted(query),
      isSoftDeleted: (id) => this.isSoftDeleted(id),
      purge: (ids, manager) => this.purge(ids, manager),
    });
  }

  async listDeleted(query: { page: number; perPage: number; search?: string }) {
    const qb = this.rules
      .createQueryBuilder('r')
      .where('r.deleted = :deleted', { deleted: true });
    if (query.search?.trim()) {
      qb.andWhere('r.source_key LIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }
    qb.orderBy('r.updatedAt', 'DESC');
    qb.skip((query.page - 1) * query.perPage).take(query.perPage);
    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((r) => ({
        id: r.id,
        title: `${r.sourceKey} / ${r.anchorKey}`,
        updatedAt: r.updatedAt,
      })),
      total,
    };
  }

  async isSoftDeleted(id: string): Promise<boolean> {
    const row = await this.rules.findOne({ where: { id, deleted: true } });
    return !!row;
  }

  async purge(ids: string[], manager: EntityManager) {
    const rows = await manager.find(ReminderRule, {
      where: { id: In(ids), deleted: true },
    });
    const titles = new Map<string, string>();
    for (const row of rows) {
      titles.set(row.id, `${row.sourceKey} / ${row.anchorKey}`);
    }
    if (rows.length) {
      await manager.delete(ReminderRule, { id: In(rows.map((r) => r.id)) });
    }
    return { files: [], titles };
  }
}