import { BadRequestException, NotFoundException } from '@nestjs/common';
import { catalogHttpError } from '../common/errors/catalog-http-error';

export const PURGE_ERROR_MAP = {
  PURGE_001: { message: 'Unknown purge type' },
  PURGE_002: { message: 'A purge reason is required' },
  PURGE_003: { message: 'No record ids were provided' },
} as const;

export type PurgeErrorCode = keyof typeof PURGE_ERROR_MAP;

export function purgeHttpError(
  code: PurgeErrorCode,
  options?: { message?: string; params?: Record<string, string> },
) {
  return catalogHttpError(PURGE_ERROR_MAP, code, options);
}

export function purgeException(
  code: PurgeErrorCode,
  options?: { message?: string },
) {
  const body = purgeHttpError(code, options);
  if (code === 'PURGE_001') {
    return new NotFoundException(body);
  }
  return new BadRequestException(body);
}