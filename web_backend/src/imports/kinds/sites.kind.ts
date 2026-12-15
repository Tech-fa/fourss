import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Site, SiteType } from '../../sites/entities/site.entity';
import { sitesPermission } from '../../permissions/permissions';
import {
  DEFAULT_TIME_ZONE,
  fromLocalDate,
  isValidTimeZone,
} from '../../util/deadline';
import type {
  ImportColumnDef,
  ImportKindDef,
  ImportRowResult,
  ImportValidateContext,
} from '../import-kind.registry';
import { parseBoolean } from '../csv-parse';
import {
  isValidImportEmail,
  resolveUserByEmail,
  rowError,
} from './import-helpers';

export const SITES_IMPORT_COLUMNS: ImportColumnDef[] = [
  { name: 'name', required: true, description: 'Site name' },
  { name: 'code', required: false, description: 'Unique site code' },
  { name: 'type', required: true, description: 'Site type' },
  { name: 'address_line1', required: false, description: 'Address line 1' },
  { name: 'address_line2', required: false, description: 'Address line 2' },
  { name: 'city', required: false, description: 'City' },
  { name: 'province', required: false, description: 'Province' },
  { name: 'postal_code', required: false, description: 'Postal code' },
  { name: 'country', required: false, description: 'Country (ISO 2)' },
  { name: 'time_zone', required: false, description: 'IANA time zone' },
  { name: 'active_from', required: false, description: 'Active from (YYYY-MM-DD)' },
  { name: 'active_to', required: false, description: 'Active to (YYYY-MM-DD)' },
  { name: 'owner_email', required: false, description: 'Site owner email' },
  { name: 'is_main_office', required: false, description: 'Main office (yes/no)' },
];

const SITE_TYPE_VALUES = new Set(Object.values(SiteType));

function parseSiteDate(
  value: string,
  tz: string,
  column: string,
): { ms: number | null; error?: ReturnType<typeof rowError> } {
  if (!value?.trim()) {
    return { ms: null };
  }
  try {
    return { ms: fromLocalDate(value.trim(), tz) };
  } catch {
    return { ms: null, error: rowError(column, 'IMPORT_024') };
  }
}

function siteMatchesRow(site: Site, data: Record<string, string>): boolean {
  const tz = site.timeZone || DEFAULT_TIME_ZONE;
  const parseOpt = (col: string) => {
    if (!data[col]?.trim()) return null;
    try {
      return fromLocalDate(data[col].trim(), tz);
    } catch {
      return null;
    }
  };
  const mainParsed = parseBoolean(data.is_main_office ?? '');
  const mainOffice = mainParsed === null ? false : mainParsed;
  return (
    site.name.trim() === data.name.trim() &&
    (site.code?.trim() ?? '') === (data.code?.trim() ?? '') &&
    site.type === data.type.trim() &&
    (site.addressLine1 ?? '') === (data.address_line1?.trim() ?? '') &&
    (site.addressLine2 ?? '') === (data.address_line2?.trim() ?? '') &&
    (site.city ?? '') === (data.city?.trim() ?? '') &&
    (site.province ?? 'ON') === (data.province?.trim() || 'ON') &&
    (site.postalCode ?? '') === (data.postal_code?.trim() ?? '') &&
    (site.country ?? 'CA') === (data.country?.trim() || 'CA') &&
    (site.timeZone || DEFAULT_TIME_ZONE) ===
      (data.time_zone?.trim() || DEFAULT_TIME_ZONE) &&
    site.activeFrom === parseOpt('active_from') &&
    site.activeTo === parseOpt('active_to') &&
    !!site.isMainOffice === mainOffice
  );
}

@Injectable()
export class SitesImportKind {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  buildDef(): ImportKindDef {
    return {
      kind: 'sites',
      labelKey: 'imports.kinds.sites',
      permission: {
        subject: sitesPermission.subject,
        actions: ['read', 'create', 'update'],
      },
      columns: SITES_IMPORT_COLUMNS,
      example: {
        name: 'North Plant',
        code: 'NP1',
        type: SiteType.PLANT,
        address_line1: '100 Industrial Rd',
        city: 'Toronto',
        province: 'ON',
        postal_code: 'M5V 1A1',
        country: 'CA',
        time_zone: DEFAULT_TIME_ZONE,
        active_from: '2024-01-01',
        active_to: '',
        owner_email: '',
        is_main_office: 'no',
      },
      validate: (rows, ctx) => this.validate(rows, ctx),
      commit: (rows, manager, user) => this.commit(rows, manager, user),
    };
  }

  private em(manager?: EntityManager): EntityManager {
    return manager ?? this.dataSource.manager;
  }

  async validate(
    rows: ImportRowResult[],
    _ctx: ImportValidateContext,
    manager?: EntityManager,
  ): Promise<ImportRowResult[]> {
    const em = this.em(manager);
    const codes = new Map<string, number>();
    const names = new Map<string, number>();
    const mainOfficeRows: number[] = [];
    const out: ImportRowResult[] = [];

    const existingMain = await em.getRepository(Site).findOne({
      where: { isMainOffice: true, deleted: false },
    });

    for (const row of rows) {
      const errors = [...row.errors];
      const data = row.data;

      if (!data.name?.trim()) {
        errors.push(rowError('name', 'IMPORT_022'));
      }
      if (!data.type?.trim()) {
        errors.push(rowError('type', 'IMPORT_022'));
      } else if (!SITE_TYPE_VALUES.has(data.type.trim() as SiteType)) {
        errors.push(rowError('type', 'IMPORT_028'));
      }

      const codeKey = data.code?.trim().toLowerCase();
      if (codeKey) {
        const other = codes.get(codeKey);
        if (other !== undefined) {
          errors.push(rowError('code', 'IMPORT_030'));
        } else {
          codes.set(codeKey, row.row);
        }
      }
      const nameKey = data.name?.trim().toLowerCase();
      if (nameKey) {
        const other = names.get(nameKey);
        if (other !== undefined) {
          errors.push(rowError('name', 'IMPORT_031'));
        } else {
          names.set(nameKey, row.row);
        }
      }

      const tzInput = data.time_zone?.trim() || DEFAULT_TIME_ZONE;
      if (data.time_zone?.trim() && !isValidTimeZone(data.time_zone.trim())) {
        errors.push(rowError('time_zone', 'IMPORT_025'));
      }

      const fromRes = parseSiteDate(data.active_from ?? '', tzInput, 'active_from');
      if (fromRes.error) errors.push(fromRes.error);
      const toRes = parseSiteDate(data.active_to ?? '', tzInput, 'active_to');
      if (toRes.error) errors.push(toRes.error);
      if (fromRes.ms != null && toRes.ms != null && toRes.ms < fromRes.ms) {
        errors.push(rowError('active_to', 'IMPORT_026'));
      }

      if (data.owner_email?.trim() && !isValidImportEmail(data.owner_email)) {
        errors.push(rowError('owner_email', 'IMPORT_014'));
      }

      const mainParsed = parseBoolean(data.is_main_office ?? '');
      if (data.is_main_office?.trim() && mainParsed === null) {
        errors.push(rowError('is_main_office', 'IMPORT_023'));
      } else if (mainParsed) {
        mainOfficeRows.push(row.row);
      }

      if (!errors.length && data.name?.trim()) {
        const repo = em.getRepository(Site);
        if (codeKey) {
          const byCode = await repo
            .createQueryBuilder('site')
            .where('site.deleted = :deleted', { deleted: false })
            .andWhere('LOWER(site.code) = LOWER(:code)', { code: codeKey })
            .getOne();
          if (byCode && byCode.name.toLowerCase() !== nameKey) {
            // upsert by code — ok
          }
        }
        const byName = await repo
          .createQueryBuilder('site')
          .where('site.deleted = :deleted', { deleted: false })
          .andWhere('LOWER(site.name) = LOWER(:name)', { name: data.name.trim() })
          .getOne();
        if (byName && codeKey) {
          const byCode = await repo
            .createQueryBuilder('site')
            .where('site.deleted = :deleted', { deleted: false })
            .andWhere('LOWER(site.code) = LOWER(:code)', { code: codeKey })
            .getOne();
          if (byCode && byCode.id !== byName.id) {
            errors.push(rowError('code', 'IMPORT_030'));
          }
        }
        if (data.owner_email?.trim()) {
          const owner = await resolveUserByEmail(em, data.owner_email);
          if (!owner) {
            errors.push(rowError('owner_email', 'IMPORT_034'));
          }
        }
      }

      out.push({ ...row, errors });
    }

    let validated = out;
    if (mainOfficeRows.length > 1) {
      validated = validated.map((row) =>
        mainOfficeRows.includes(row.row)
          ? {
              ...row,
              errors: row.errors.some((e) => e.code === 'IMPORT_027')
                ? row.errors
                : [...row.errors, rowError('is_main_office', 'IMPORT_027')],
            }
          : row,
      );
    }
    if (existingMain) {
      validated = validated.map((row) => {
        if (
          row.errors.length > 0 ||
          parseBoolean(row.data.is_main_office ?? '') !== true
        ) {
          return row;
        }
        const code = row.data.code?.trim().toLowerCase();
        const matchesExisting =
          (existingMain.code &&
            code &&
            existingMain.code.toLowerCase() === code) ||
          existingMain.name.toLowerCase() ===
            row.data.name.trim().toLowerCase();
        if (matchesExisting) {
          return row;
        }
        return {
          ...row,
          errors: [...row.errors, rowError('is_main_office', 'IMPORT_027')],
        };
      });
    }
    return validated;
  }

  async commit(
    rows: ImportRowResult[],
    manager: EntityManager,
    user: { id: string },
  ) {
    const validated = await this.validate(rows, { actorId: '', teamIds: [] }, manager);
    const validRows = validated.filter((r) => r.errors.length === 0);
    let created = 0;
    let updated = 0;
    let unchanged = 0;
    const repo = manager.getRepository(Site);
    const now = Date.now();

    for (const row of validRows) {
      const data = row.data;
      const code = data.code?.trim();
      let site: Site | null = null;
      if (code) {
        site = await repo
          .createQueryBuilder('site')
          .where('site.deleted = :deleted', { deleted: false })
          .andWhere('LOWER(site.code) = LOWER(:code)', { code })
          .getOne();
      }
      if (!site) {
        site = await repo
          .createQueryBuilder('site')
          .where('site.deleted = :deleted', { deleted: false })
          .andWhere('LOWER(site.name) = LOWER(:name)', {
            name: data.name.trim(),
          })
          .getOne();
      }

      const tz =
        data.time_zone?.trim() && isValidTimeZone(data.time_zone.trim())
          ? data.time_zone.trim()
          : DEFAULT_TIME_ZONE;
      const fromRes = parseSiteDate(data.active_from ?? '', tz, 'active_from');
      const toRes = parseSiteDate(data.active_to ?? '', tz, 'active_to');
      const mainOffice = parseBoolean(data.is_main_office ?? '') ?? false;
      let ownerUserId: string | null = null;
      if (data.owner_email?.trim()) {
        const owner = await resolveUserByEmail(manager, data.owner_email);
        ownerUserId = owner?.id ?? null;
      }

      if (site && siteMatchesRow(site, data)) {
        unchanged += 1;
        continue;
      }

      if (site) {
        site.name = data.name.trim();
        site.code = code ?? null;
        site.type = data.type.trim() as SiteType;
        site.addressLine1 = data.address_line1?.trim() || null;
        site.addressLine2 = data.address_line2?.trim() || null;
        site.city = data.city?.trim() || null;
        site.province = data.province?.trim() || 'ON';
        site.postalCode = data.postal_code?.trim() || null;
        site.country = data.country?.trim() || 'CA';
        site.timeZone = tz;
        site.activeFrom = fromRes.ms;
        site.activeTo = toRes.ms;
        site.ownerUserId = ownerUserId;
        site.isMainOffice = mainOffice;
        site.updatedAt = now;
        await repo.save(site);
        updated += 1;
      } else {
        await repo.save(
          repo.create({
            id: uuidv4(),
            name: data.name.trim(),
            code: code ?? null,
            type: data.type.trim() as SiteType,
            addressLine1: data.address_line1?.trim() || null,
            addressLine2: data.address_line2?.trim() || null,
            city: data.city?.trim() || null,
            province: data.province?.trim() || 'ON',
            postalCode: data.postal_code?.trim() || null,
            country: data.country?.trim() || 'CA',
            timeZone: tz,
            activeFrom: fromRes.ms,
            activeTo: toRes.ms,
            ownerUserId,
            isMainOffice: mainOffice,
            createdById: user.id,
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