import { catalogHttpError } from '../common/errors/catalog-http-error';

export const CONSULTATION_ERROR_MAP = {
  CONSULT_001: { message: 'Consultation record type is not registered' },
  CONSULT_002: { message: 'Parent record was not found' },
  CONSULT_003: { message: 'You cannot read the parent record in its team' },
  CONSULT_004: { message: 'At least one participant is required' },
  CONSULT_005: { message: 'iso_item is not a valid consultation item' },
  CONSULT_006: { message: 'method is not a valid consultation method' },
  CONSULT_007: { message: 'Each participant needs a user or a name' },
  CONSULT_008: { message: 'Consultation record was not found' },
  CONSULT_009: { message: 'Failed to create consultation record' },
  CONSULT_010: { message: 'Failed to update consultation record' },
  CONSULT_011: { message: 'Failed to delete consultation record' },
} as const;

export type ConsultationErrorCode = keyof typeof CONSULTATION_ERROR_MAP;

export function consultationHttpError(
  code: ConsultationErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(CONSULTATION_ERROR_MAP, code, options);
}