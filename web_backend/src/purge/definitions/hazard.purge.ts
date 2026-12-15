import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { Hazard } from '../../hazard/entities/hazard.entity';
import { HazardRiskAssessmentLink } from '../../hazard/entities/hazard-risk-assessment-link.entity';
import { hazardsPermission } from '../../permissions/permissions';
import { PurgeRegistry } from '../purge.registry';

@Injectable()
export class HazardPurgeDefinition implements OnModuleInit {
  readonly type = 'hazards';

  constructor(
    @InjectRepository(Hazard)
    private readonly hazards: Repository<Hazard>,
    @InjectRepository(HazardRiskAssessmentLink)
    private readonly links: Repository<HazardRiskAssessmentLink>,
  ) {}

  onModuleInit(): void {
    PurgeRegistry.register({
      type: this.type,
      labelKey: 'purge.types.hazards',
      permissionSubject: hazardsPermission.subject,
      listDeleted: (query) => this.listDeleted(query),
      isSoftDeleted: (id) => this.isSoftDeleted(id),
      purge: (ids, manager) => this.purge(ids, manager),
    });
  }

  async listDeleted(query: { page: number; perPage: number; search?: string }) {
    const qb = this.hazards
      .createQueryBuilder('h')
      .where('h.deleted = :deleted', { deleted: true });
    if (query.search?.trim()) {
      qb.andWhere('h.name LIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }
    qb.orderBy('h.updatedAt', 'DESC');
    qb.skip((query.page - 1) * query.perPage).take(query.perPage);
    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((h) => ({
        id: h.id,
        title: h.name,
        updatedAt: h.updatedAt,
      })),
      total,
    };
  }

  async isSoftDeleted(id: string): Promise<boolean> {
    const row = await this.hazards.findOne({ where: { id, deleted: true } });
    return !!row;
  }

  async purge(ids: string[], manager: EntityManager) {
    const titles = new Map<string, string>();
    const rows = await manager.find(Hazard, {
      where: { id: In(ids), deleted: true },
    });
    for (const row of rows) {
      titles.set(row.id, row.name);
    }
  const hazardIds = rows.map((r) => r.id);
    if (hazardIds.length) {
      await manager.delete(HazardRiskAssessmentLink, { hazardId: In(hazardIds) });
      await manager.delete(Hazard, { id: In(hazardIds) });
    }
    return { files: [], titles };
  }
}