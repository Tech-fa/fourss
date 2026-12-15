import { catalogHttpError } from '../common/errors/catalog-http-error';

export const LEGAL_ERROR_MAP = {
  LEGAL_001: { message: 'Invalid jurisdiction' },
  LEGAL_002: { message: 'Invalid instrument type' },
  LEGAL_003: { message: 'Title is required' },
  LEGAL_004: { message: 'Citation is required' },
  LEGAL_005: { message: 'Source URL must be http or https' },
  LEGAL_006: { message: 'Instrument not found' },
  LEGAL_007: { message: 'Instrument has requirements' },
  LEGAL_008: { message: 'Applicability rationale is required' },
  LEGAL_009: { message: 'Owner is not an active user' },
  LEGAL_010: { message: 'Topic not found' },
  LEGAL_011: { message: 'Site area does not belong to a chosen site' },
  LEGAL_012: { message: 'Instrument not found for requirement' },
  LEGAL_013: { message: 'Legal requirement not found' },
  LEGAL_014: { message: 'Unknown link record type' },
  LEGAL_015: { message: 'Linked record not found' },
  LEGAL_016: { message: 'Topic name already exists' },
  LEGAL_017: { message: 'Team not accessible' },
  LEGAL_018: { message: 'Invalid applicability' },
  LEGAL_019: { message: 'Section is required' },
  LEGAL_020: { message: 'Summary is required' },
  LEGAL_021: { message: 'Job role not found' },
  LEGAL_022: { message: 'Site not found' },
  LEGAL_023: { message: 'Select at least one sector to load' },
  LEGAL_024: { message: 'Pack topic not found in organization topics' },
  LEGAL_025: { message: 'Rejection reason is required' },
  LEGAL_026: { message: 'Requirement is not pending review' },
  LEGAL_027: { message: 'Requirement is not rejected' },
  LEGAL_028: {
    message:
      'Accept requires applicability, owner, and team for applicable requirements',
  },
} as const;

export type LegalErrorCode = keyof typeof LEGAL_ERROR_MAP;

export function legalHttpError(
  code: LegalErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(LEGAL_ERROR_MAP, code, options);
}