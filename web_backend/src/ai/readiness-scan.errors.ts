import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { catalogHttpError } from '../common/errors/catalog-http-error';

export const READINESS_ERROR_MAP = {
  READINESS_001: { message: 'Readiness scan was not found.' },
  READINESS_002: {
    message: 'This scan is not accepting findings in its current status.',
  },
  READINESS_003: {
    message: 'At most 100 findings are allowed per request.',
  },
  READINESS_004: {
    message: 'The proposed result is not on the template scale.',
  },
  READINESS_005: {
    message: 'Each finding needs at least one verified citation, or the lowest scale value with searched sources listed.',
  },
  READINESS_006: {
    message: 'A citation could not be verified for this finding.',
  },
  READINESS_007: {
    message: 'Implemented findings need a record citation dated inside the implemented window, or the lowest scale value with searched sources.',
  },
  READINESS_008: {
    message: 'PDF citations must include a page number.',
  },
  READINESS_009: {
    message: 'This gap item is not part of the scan assessment.',
  },
  READINESS_010: {
    message: 'A finding for this item and aspect was already decided.',
  },
  READINESS_011: {
    message:
      'Gap item {gapItemId} still lacks a finding for documented or implemented.',
  },
  READINESS_012: { message: 'This finding is no longer pending.' },
  READINESS_013: {
    message: 'One or more source documents are not available for this team.',
  },
  READINESS_014: {
    message: 'Gap template must be published and match the standard version.',
  },
} as const;

export type ReadinessErrorCode = keyof typeof READINESS_ERROR_MAP;

export function readinessHttpError(
  code: ReadinessErrorCode,
  options?: { message?: string; params?: Record<string, string> },
) {
  return catalogHttpError(READINESS_ERROR_MAP, code, options);
}

export function readinessException(
  code: ReadinessErrorCode,
  options?: { message?: string; params?: Record<string, string> },
): Error {
  const body = readinessHttpError(code, options);
  if (code === 'READINESS_001') {
    return new NotFoundException(body);
  }
  if (code === 'READINESS_010' || code === 'READINESS_012') {
    return new BadRequestException(body);
  }
  return new BadRequestException(body);
}