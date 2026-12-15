import { catalogHttpError } from '../common/errors/catalog-http-error';

export const HAZARD_ERROR_MAP = {
  HAZARD_001: { message: 'Hazard type already exists' },
  HAZARD_002: { message: 'Failed to create hazard type' },
  HAZARD_003: { message: 'Failed to find hazard types' },
  HAZARD_004: { message: 'Hazard type not found' },
  HAZARD_005: { message: 'Hazard type name already exists' },
  HAZARD_006: { message: 'Failed to update hazard type' },
  HAZARD_007: { message: 'Hazard type has hazards' },
  HAZARD_008: { message: 'Failed to delete hazard type' },
  HAZARD_009: { message: 'Cannot modify or delete a default hazard type' },
  HAZARD_010: { message: 'Hazard already exists' },
  HAZARD_011: { message: 'Failed to create hazard' },
  HAZARD_012: { message: 'Failed to find hazards' },
  HAZARD_013: { message: 'Hazard not found' },
  HAZARD_014: { message: 'Hazard name already exists' },
  HAZARD_015: { message: 'Failed to update hazard' },
  HAZARD_016: { message: 'Failed to delete hazard' },
  HAZARD_017: { message: 'Risk assessment not found' },
  HAZARD_018: { message: 'System hazard types cannot be renamed' },
  HAZARD_019: { message: 'System hazard types cannot be re-parented' },
  HAZARD_020: { message: 'System hazard types cannot be deleted' },
  HAZARD_021: { message: 'Parent hazard type not found' },
  HAZARD_022: {
    message: 'Hazard types support only one level of nesting',
  },
  HAZARD_023: { message: 'Parent hazard type must be a system category' },
  HAZARD_024: { message: 'Cannot change parent of a hazard type' },
  HAZARD_025: { message: 'Hazard type code is already in use' },
  HAZARD_026: { message: 'Invalid hazard type tree request' },
  HAZARD_027: { message: 'Hazard type has child types' },
  HAZARD_028: { message: 'Custom hazard type name is required' },
  HAZARD_029: { message: 'Hazard not accessible for this team' },
} as const;

export type HazardErrorCode = keyof typeof HAZARD_ERROR_MAP;

export function hazardHttpError(
  code: HazardErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(HAZARD_ERROR_MAP, code, options);
}
