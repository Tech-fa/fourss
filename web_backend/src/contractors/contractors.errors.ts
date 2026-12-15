import { catalogHttpError } from '../common/errors/catalog-http-error';

export const CONTRACTOR_ERROR_MAP = {
  CONTRACTOR_001: { message: 'Contractor not found' },
  CONTRACTOR_002: { message: 'A contractor with this name already exists' },
  CONTRACTOR_003: {
    message: 'WSIB clearance expiry must be on or after the valid-from date',
  },
  CONTRACTOR_004: { message: 'Contact not found' },
  CONTRACTOR_005: { message: 'Only one primary contact is allowed per contractor' },
  CONTRACTOR_006: { message: 'One or more sites are invalid or inactive' },
  CONTRACTOR_007: { message: 'Invalid certificate kind' },
  CONTRACTOR_008: { message: 'Certificate file upload failed' },
} as const;

export type ContractorErrorCode = keyof typeof CONTRACTOR_ERROR_MAP;

export function contractorHttpError(
  code: ContractorErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(CONTRACTOR_ERROR_MAP, code, options);
}