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
