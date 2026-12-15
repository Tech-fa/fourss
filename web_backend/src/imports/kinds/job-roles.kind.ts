import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  JobRole,
  JobRoleCategory,
} from '../../job-roles/entities/job-role.entity';
import { jobRolesPermission } from '../../permissions/permissions';
import type {
  ImportColumnDef,
  ImportKindDef,
  ImportRowResult,
  ImportValidateContext,
} from '../import-kind.registry';
import { rowError } from './import-helpers';

export const JOB_ROLES_IMPORT_COLUMNS: ImportColumnDef[] = [
  { name: 'name', required: true, description: 'Job role name' },
  { name: 'description', required: false, description: 'Description' },
  { name: 'category', required: false, description: 'manager_supervisor or worker' },
];

const CATEGORY_VALUES = new Set(Object.values(JobRoleCategory));

@Injectable()
export class JobRolesImportKind {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  buildDef(): ImportKindDef {
    return {
      kind: 'job_roles',
      labelKey: 'imports.kinds.job_roles',
      permission: {
        subject: jobRolesPermission.subject,
        actions: ['read', 'create', 'update'],
      },
      columns: JOB_ROLES_IMPORT_COLUMNS,
      example: {
        name: 'Forklift operator',
        description: 'Licensed forklift operator',
        category: JobRoleCategory.WORKER,
      },
      validate: (rows, ctx) => this.validate(rows, ctx),
      commit: (rows, manager, _user) => this.commit(rows, manager),
    };
  }

  async validate(
    rows: ImportRowResult[],
    _ctx: ImportValidateContext,
  ): Promise<ImportRowResult[]> {
    const names = new Map<string, number>();
    const out: ImportRowResult[] = [];
    for (const row of rows) {
      const errors = [...row.errors];
      const data = row.data;
      if (!data.name?.trim()) {
        errors.push(rowError('name', 'IMPORT_022'));
      }
      const nameKey = data.name?.trim().toLowerCase();
      if (nameKey) {
        const other = names.get(nameKey);
        if (other !== undefined) {
          errors.push(rowError('name', 'IMPORT_032'));
        } else {
          names.set(nameKey, row.row);
        }
      }
      if (data.category?.trim()) {
        if (!CATEGORY_VALUES.has(data.category.trim() as JobRoleCategory)) {
          errors.push(rowError('category', 'IMPORT_033'));
        }
      }
      out.push({ ...row, errors });
    }
    return out;
  }

  async commit(rows: ImportRowResult[], manager: EntityManager) {
    const validated = await this.validate(rows, { actorId: '', teamIds: [] });
    const validRows = validated.filter((r) => r.errors.length === 0);
    let created = 0;
    let updated = 0;
    let unchanged = 0;
    const repo = manager.getRepository(JobRole);
    const now = Date.now();

    for (const row of validRows) {
      const data = row.data;
      const existing = await repo
        .createQueryBuilder('role')
        .where('role.deleted = :deleted', { deleted: false })
        .andWhere('LOWER(role.name) = LOWER(:name)', { name: data.name.trim() })
        .getOne();
      const category = (data.category?.trim() as JobRoleCategory) || JobRoleCategory.WORKER;
      const description = data.description?.trim() || null;
      if (existing) {
        const same =
          existing.category === category &&
          (existing.description ?? '') === (description ?? '');
        if (same) {
          unchanged += 1;
          continue;
        }
        existing.description = description;
        existing.category = category;
        existing.updatedAt = now;
        await repo.save(existing);
        updated += 1;
      } else {
        await repo.save(
          repo.create({
            id: uuidv4(),
            name: data.name.trim(),
            description,
            category,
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