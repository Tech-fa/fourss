import { EntityManager } from 'typeorm';
import { Site } from '../../sites/entities/site.entity';
import { User } from '../../user/user.entity';
import type { ImportRowError } from '../import-kind.registry';

const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function isValidImportEmail(email: string): boolean {
  if (!email || email.length > 255) {
    return false;
  }
  return EMAIL_PATTERN.test(email.trim());
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function rowError(
  column: string,
  code: string,
  params?: Record<string, string>,
): ImportRowError {
  return { column, code, params };
}

export async function resolveSiteByCodeOrName(
  manager: EntityManager,
  ref: string,
): Promise<Site | null> {
  const trimmed = ref?.trim();
  if (!trimmed) {
    return null;
  }
  const byCode = await manager
    .getRepository(Site)
    .createQueryBuilder('site')
    .where('site.deleted = :deleted', { deleted: false })
    .andWhere('LOWER(site.code) = LOWER(:code)', { code: trimmed })
    .andWhere('site.code IS NOT NULL')
    .getOne();
  if (byCode) {
    return byCode;
  }
  return manager
    .getRepository(Site)
    .createQueryBuilder('site')
    .where('site.deleted = :deleted', { deleted: false })
    .andWhere('LOWER(site.name) = LOWER(:name)', { name: trimmed })
    .getOne();
}

export async function resolveUserByEmail(
  manager: EntityManager,
  email: string,
): Promise<User | null> {
  const norm = normalizeEmail(email);
  if (!norm) {
    return null;
  }
  return manager
    .getRepository(User)
    .createQueryBuilder('user')
    .where('user.deleted = :deleted', { deleted: false })
    .andWhere('LOWER(user.email) = LOWER(:email)', { email: norm })
    .getOne();
}