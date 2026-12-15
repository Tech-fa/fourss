import { BadRequestException, NotFoundException } from '@nestjs/common';
import { catalogHttpError } from '../common/errors/catalog-http-error';

export const EVIDENCE_ERROR_MAP = {
  EVIDENCE_001: { message: 'Unknown evidence record type' },
  EVIDENCE_002: { message: 'Record not found' },
  EVIDENCE_003: { message: 'Clause not found' },
  EVIDENCE_004: { message: 'This clause is already linked to the record' },
  EVIDENCE_005: { message: 'Evidence link not found' },
  EVIDENCE_006: { message: 'Note must be at most 2000 characters' },
  EVIDENCE_007: { message: 'Mapping rule not found' },
  EVIDENCE_008: { message: 'A mapping rule for this record type and clause already exists' },
  EVIDENCE_009: { message: 'Version pinning is not supported for this record type' },
  EVIDENCE_010: { message: 'Record version not found' },
} as const;

export type EvidenceErrorCode = keyof typeof EVIDENCE_ERROR_MAP;

export function evidenceHttpError(
  code: EvidenceErrorCode,
  options?: { message?: string; params?: Record<string, string> },
) {
  return catalogHttpError(EVIDENCE_ERROR_MAP, code, options);
}

export function evidenceException(
  code: EvidenceErrorCode,
  options?: { message?: string },
) {
  const body = evidenceHttpError(code, options);
  if (
    code === 'EVIDENCE_002' ||
    code === 'EVIDENCE_005' ||
    code === 'EVIDENCE_007' ||
    code === 'EVIDENCE_003'
  ) {
    return new NotFoundException(body);
  }
  return new BadRequestException(body);
}