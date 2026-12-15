import { BadRequestException, NotFoundException } from '@nestjs/common';
import { catalogHttpError } from '../common/errors/catalog-http-error';

export const CROSSWALK_ERROR_MAP = {
  CROSSWALK_001: { message: 'Crosswalk not found' },
  CROSSWALK_002: { message: 'Source or target clause not found' },
  CROSSWALK_003: {
    message: 'Both clauses must belong to different standard versions',
  },
  CROSSWALK_004: { message: 'This clause pair is already crosswalked' },
  CROSSWALK_005: { message: 'Standard version not found' },
  CROSSWALK_006: {
    message: 'Transition compares two versions of the same standard',
  },
  CROSSWALK_007: { message: 'Transition plan not found' },
  CROSSWALK_008: { message: 'Transition item not found' },
  CROSSWALK_009: { message: 'Target clause is not valid for this remap' },
  CROSSWALK_010: { message: 'Transition item is not pending' },
  CROSSWALK_011: { message: 'Crosswalk CSV is empty or invalid' },
  CROSSWALK_012: { message: 'Clause number not found in this version' },
  CROSSWALK_013: { message: 'COR equivalency document not found' },
  CROSSWALK_014: { message: 'Linked document not found' },
  CROSSWALK_015: {
    message: 'An active COR equivalency document for this kind already exists',
  },
  CROSSWALK_016: { message: 'Bulk remap applies only to renumbered items' },
  CROSSWALK_017: { message: 'Dismiss requires a note' },
} as const;

export type CrosswalkErrorCode = keyof typeof CROSSWALK_ERROR_MAP;

export function crosswalkHttpError(
  code: CrosswalkErrorCode,
  options?: { message?: string; params?: Record<string, string> },
) {
  return catalogHttpError(CROSSWALK_ERROR_MAP, code, options);
}

export function crosswalkException(
  code: CrosswalkErrorCode,
  options?: { message?: string },
) {
  const body = crosswalkHttpError(code, options);
  if (code === 'CROSSWALK_001' || code === 'CROSSWALK_007' || code === 'CROSSWALK_008' || code === 'CROSSWALK_013') {
    throw new NotFoundException(body);
  }
  throw new BadRequestException(body);
}