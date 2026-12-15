import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { hoursWorkedPermission } from '../permissions/permissions';
import type {
  ImportColumnDef,
  ImportCommitOutcome,
  ImportKindDef,
  ImportRowResult,
  ImportValidateContext,
} from '../imports/import-kind.registry';
import { resolveSiteByCodeOrName, rowError } from '../imports/kinds/import-helpers';
import { HoursWorkedService } from './hours-worked.service';
import { parseHoursValue } from './hours-value';
import { hoursHttpError, type HoursErrorCode } from './hours-worked.errors';
import { BadRequestException } from '@nestjs/common';
import { YEAR_MONTH } from '../util/deadline';

export const HOURS_WORKED_IMPORT_COLUMNS: ImportColumnDef[] = [
  { name: 'site', required: true, description: 'Site code or name' },
  { name: 'period', required: true, description: 'Month YYYY-MM' },
  {
    name: 'employee_hours',
    required: true,
    description: 'Employee hours (2 decimals max)',
  },
  {
    name: 'contractor_hours',
    required: true,
    description: 'Contractor hours (2 decimals max)',
  },
  { name: 'note', required: false, description: 'Optional note' },
];

@Injectable()
export class HoursWorkedImportKind {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly hoursWorkedService: HoursWorkedService,
  ) {}

  buildDef(): ImportKindDef {
    return {
      kind: 'hours_worked',
      labelKey: 'imports.kinds.hours_worked',
      permission: {
        subject: hoursWorkedPermission.subject,
        actions: ['read', 'create', 'update'],
      },
      columns: HOURS_WORKED_IMPORT_COLUMNS,
      example: {
        site: 'NP1',
        period: '2026-01',
        employee_hours: '1600.00',
        contractor_hours: '400.50',
        note: '',
      },
      validate: (rows, ctx) => this.validate(rows, ctx),
      commit: (rows, manager, user) => this.commit(rows, manager, user),
    };
  }

  private managerOrDefault(manager?: EntityManager): EntityManager {
    return manager ?? this.dataSource.manager;
  }

  private mapHoursError(err: unknown): string {
    if (err instanceof BadRequestException) {
      const body = err.getResponse() as { code?: HoursErrorCode };
      return body?.code ?? 'HOURS_005';
    }
    return 'HOURS_005';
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
      if (!data.period?.trim()) {
        errors.push(rowError('period', 'IMPORT_022'));
      } else if (!YEAR_MONTH.test(data.period.trim())) {
        errors.push(rowError('period', 'IMPORT_024'));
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

      if (data.period?.trim() && siteId) {
        const key = `${siteId}:${data.period.trim()}`;
        const otherRow = composite.get(key);
        if (otherRow !== undefined) {
          errors.push(rowError('period', 'IMPORT_029'));
        } else {
          composite.set(key, row.row);
        }
      }

      try {
        parseHoursValue(data.employee_hours ?? '0');
      } catch {
        errors.push(rowError('employee_hours', 'IMPORT_024'));
      }
      try {
        parseHoursValue(data.contractor_hours ?? '0');
      } catch {
        errors.push(rowError('contractor_hours', 'IMPORT_024'));
      }

      if (
        siteId &&
        data.period?.trim() &&
        YEAR_MONTH.test(data.period.trim()) &&
        errors.length === row.errors.length
      ) {
        const site = await resolveSiteByCodeOrName(em, data.site);
        if (
          site &&
          !this.hoursWorkedService.isSiteActiveDuringMonth(
            site,
            data.period.trim(),
          )
        ) {
          errors.push(rowError('period', 'HOURS_004'));
        }
        try {
          this.hoursWorkedService.assertValidPeriod(data.period.trim());
        } catch (err) {
          const code = this.mapHoursError(err);
          errors.push(rowError('period', code));
        }
      }

      out.push({ ...row, errors });
    }
    return out;
  }

  async commit(
    rows: ImportRowResult[],
    manager: EntityManager,
    user: { id: string },
  ): Promise<ImportCommitOutcome> {
    let created = 0;
    let updated = 0;
    let unchanged = 0;
    for (const row of rows) {
      if (row.errors.length > 0) {
        throw new BadRequestException(hoursHttpError('HOURS_005'));
      }
      const data = row.data;
      const site = await resolveSiteByCodeOrName(manager, data.site);
      if (!site) {
        throw new BadRequestException(hoursHttpError('HOURS_004'));
      }
      const employeeHours = parseHoursValue(data.employee_hours ?? '0');
      const contractorHours = parseHoursValue(data.contractor_hours ?? '0');
      const outcome = await this.hoursWorkedService.upsertFromImport(manager, {
        siteId: site.id,
        period: data.period.trim(),
        employeeHours,
        contractorHours,
        note: data.note,
        userId: user.id,
      });
      if (outcome === 'created') {
        created += 1;
      } else {
        updated += 1;
      }
    }
    return { created, updated, unchanged };
  }
}