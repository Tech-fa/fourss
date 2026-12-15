import { catalogHttpError } from '../common/errors/catalog-http-error';

export const INSPECTION_ERROR_MAP = {
  INSPECTION_001: { message: 'Inspection template not found' },
  INSPECTION_002: { message: 'Inspection template version not found' },
  INSPECTION_003: { message: 'A draft version already exists' },
  INSPECTION_004: { message: 'No published version to start a draft from' },
  INSPECTION_005: { message: 'Only a draft version can be edited' },
  INSPECTION_006: { message: 'No draft version exists' },
  INSPECTION_007: { message: 'A draft with no items cannot be published' },
  INSPECTION_008: { message: 'Number item minimum cannot exceed maximum' },
  INSPECTION_009: {
    message: 'Photo and signature items cannot have numeric limits',
  },
  INSPECTION_010: { message: 'Section sort order must be contiguous from zero' },
  INSPECTION_011: { message: 'Item sort order must be contiguous from zero' },
  INSPECTION_012: {
    message: 'Template cannot be deleted while inspections use it',
  },
  INSPECTION_013: { message: 'Only a draft version can be published' },
  INSPECTION_014: { message: 'Only a published version can be retired' },
  INSPECTION_015: { message: 'No published version to retire' },
  INSPECTION_016: { message: 'Hazard type not found' },
  INSPECTION_017: { message: 'Equipment type not found' },
  INSPECTION_018: { message: 'Clause not found' },
  INSPECTION_019: { message: 'Equipment type name already exists' },
  INSPECTION_020: { message: 'Site or area is invalid' },
  INSPECTION_021: { message: 'Legal link target is not available' },
} as const;

export type InspectionErrorCode = keyof typeof INSPECTION_ERROR_MAP;

export function inspectionHttpError(
  code: InspectionErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(INSPECTION_ERROR_MAP, code, options);
}