import { catalogHttpError } from '../common/errors/catalog-http-error';

export const HOURS_ERROR_MAP = {
  HOURS_001: { message: 'Hours worked entry not found' },
  HOURS_002: { message: 'Period must be YYYY-MM' },
  HOURS_003: {
    message: 'Period cannot be later than the current calendar month',
  },
  HOURS_004: { message: 'Site is not active during this month' },
  HOURS_005: { message: 'Hours must be zero or greater' },
  HOURS_006: { message: 'Hours allow at most two decimal places' },
  HOURS_007: { message: 'Hours cannot exceed 10,000,000' },
  HOURS_008: {
    message: 'An entry already exists for this site and month',
  },
  HOURS_009: { message: 'from period must be on or before to period' },
} as const;

export type HoursErrorCode = keyof typeof HOURS_ERROR_MAP;

export function hoursHttpError(
  code: HoursErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(HOURS_ERROR_MAP, code, options);
}