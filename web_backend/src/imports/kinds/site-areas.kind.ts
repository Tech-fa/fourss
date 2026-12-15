import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { SiteArea } from '../../sites/entities/site-area.entity';
import { sitesPermission } from '../../permissions/permissions';
import type {
  ImportColumnDef,
  ImportKindDef,
  ImportRowResult,
  ImportValidateContext,
} from '../import-kind.registry';
import { resolveSiteByCodeOrName, rowError } from './import-helpers';

export const SITE_AREAS_IMPORT_COLUMNS: ImportColumnDef[] = [
  { name: 'site', required: true, description: 'Site code or name' },
  { name: 'name', required: true, description: 'Area name' },
  { name: 'description', required: false, description: 'Description' },
];

@Injectable()
export class SiteAreasImportKind {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  buildDef(): ImportKindDef {
    return {
      kind: 'site_areas',
      labelKey: 'imports.kinds.site_areas',
      permission: {
        subject: sitesPermission.subject,
        actions: ['read', 'create', 'update'],
      },
      columns: SITE_AREAS_IMPORT_COLUMNS,
      example: {
        site: 'NP1',
        name: 'Loading dock',
        description: 'Receiving area',
      },
      validate: (rows, ctx) => this.validate(rows, ctx),
      commit: (rows, manager, user) => this.commit(rows, manager, user),
    };
  }

  private managerOrDefault(manager?: EntityManager): EntityManager {
    return manager ?? this.dataSource.manager;
  }

  async validate(
    rows: ImportRowResult[],
    _ctx: ImportValidateContext,
    manager?: EntityManager,
  ): Promise<ImportRowResult[]> {
    const em = this.managerOrDefault(manager);
    const composite = new Map<string, number>();

    const out: ImportRowResult[] = [];
    for (const row of rows) {
      const errors = [...row.errors];
      const data = row.data;
      if (!data.site?.trim()) {
        errors.push(rowError('site', 'IMPORT_022'));
      }
      if (!data.name?.trim()) {
        errors.push(rowError('name', 'IMPORT_022'));
      }

      let siteId: string | null = null;
      if (data.site?.trim()) {
        const site = await resolveSiteByCodeOrName(em, data.site);
        if (!site) {
          errors.push(rowError('site', 'IMPORT_019'));
        } else {
          siteId = site.id;
        }
      }

      if (siteId && data.name?.trim()) {
        const key = `${siteId}:${data.name.trim().toLowerCase()}`;
        const other = composite.get(key);
        if (other !== undefined) {
          errors.push(rowError('name', 'IMPORT_029'));
        } else {
          composite.set(key, row.row);
        }
        const existing = await em
          .getRepository(SiteArea)
          .createQueryBuilder('area')
          .where('area.site_id = :siteId', { siteId })
          .andWhere('area.deleted = :deleted', { deleted: false })
          .andWhere('LOWER(area.name) = LOWER(:name)', { name: data.name.trim() })
          .getOne();
        if (existing) {
          const sameDesc =
            (existing.description ?? '') === (data.description?.trim() ?? '');
          if (sameDesc) {
            // unchanged candidate — allowed
          }
        }
      }

      out.push({ ...row, errors });
    }
    return out;
  }

  async commit(
    rows: ImportRowResult[],
    manager: EntityManager,
    _user: { id: string },
  ) {
    const validated = await this.validate(rows, { actorId: '', teamIds: [] }, manager);
    const validRows = validated.filter((r) => r.errors.length === 0);
    let created = 0;
    let updated = 0;
    let unchanged = 0;
    const repo = manager.getRepository(SiteArea);
    const now = Date.now();

    for (const row of validRows) {
      const data = row.data;
      const site = await resolveSiteByCodeOrName(manager, data.site);
      if (!site) {
        continue;
      }
      const existing = await repo
        .createQueryBuilder('area')
        .where('area.site_id = :siteId', { siteId: site.id })
        .andWhere('area.deleted = :deleted', { deleted: false })
        .andWhere('LOWER(area.name) = LOWER(:name)', { name: data.name.trim() })
        .getOne();
      const desc = data.description?.trim() || null;
      if (existing) {
        const same =
          (existing.description ?? '') === (desc ?? '') &&
          existing.name.trim() === data.name.trim();
        if (same) {
          unchanged += 1;
          continue;
        }
        existing.description = desc;
        existing.updatedAt = now;
        await repo.save(existing);
        updated += 1;
      } else {
        await repo.save(
          repo.create({
            id: uuidv4(),
            siteId: site.id,
            name: data.name.trim(),
            description: desc,
            active: true,
            createdAt: now,
            updatedAt: now,
            deleted: false,
          }),
        );
        created += 1;
      }
    }

    return { created, updated, unchanged };
  }
}