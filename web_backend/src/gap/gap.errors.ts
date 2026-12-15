import { catalogHttpError } from '../common/errors/catalog-http-error';

export const GAP_ERROR_MAP = {
  GAP_001: { message: 'Scale not found' },
  GAP_002: { message: 'Built-in scale cannot be changed' },
  GAP_003: { message: 'Built-in scale cannot be deleted' },
  GAP_004: { message: 'A scale needs at least two levels' },
  GAP_005: { message: 'A scale may have only one not-applicable level' },
  GAP_006: { message: 'Score percent must be between 0 and 100' },
  GAP_007: { message: 'Gap template not found' },
  GAP_008: { message: 'Built-in template cannot be changed' },
  GAP_009: { message: 'Built-in template cannot be deleted' },
  GAP_010: { message: 'Only published templates can start assessments' },
  GAP_011: { message: 'Template is not editable in this status' },
  GAP_012: { message: 'Template question not found' },
  GAP_013: { message: 'Gap assessment not found' },
  GAP_014: { message: 'Only draft assessments can be deleted' },
  GAP_015: { message: 'Completed gap assessments are read-only' },
  GAP_016: { message: 'Gap item not found' },
  GAP_017: { message: 'Evidence must be a record link or an uploaded file' },
  GAP_018: { message: 'Evidence record type is not registered' },
  GAP_019: { message: 'Gap item evidence not found' },
  GAP_020: { message: 'Item is not fully scored' },
  GAP_021: { message: 'Gap item is missing required gap fields' },
  GAP_022: { message: 'Not applicable requires a justification' },
  GAP_023: { message: 'Level does not belong to the template scale' },
  GAP_024: { message: 'Clause does not belong to the template standard version' },
  GAP_025: { message: 'Invalid template status transition' },
  GAP_026: { message: 'Standard version not found' },
  GAP_027: { message: 'Site or team is invalid' },
  GAP_028: { message: 'Interviewee role is required' },
  GAP_029: { message: 'Lead assessor is invalid' },
} as const;

export type GapErrorCode = keyof typeof GAP_ERROR_MAP;

export function gapHttpError(
  code: GapErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(GAP_ERROR_MAP, code, options);
}