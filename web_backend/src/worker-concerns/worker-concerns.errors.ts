import { catalogHttpError } from '../common/errors/catalog-http-error';

export const CONCERN_ERROR_MAP = {
  CONCERN_001: { message: 'Worker concern not found' },
  CONCERN_002: { message: 'Invalid status transition' },
  CONCERN_003: { message: 'Response text is required' },
  CONCERN_004: { message: 'Cannot close before responding' },
  CONCERN_005: { message: 'Invalid tracking code' },
  CONCERN_006: { message: 'Too many tracking attempts' },
  CONCERN_007: { message: 'Handling team is not configured' },
  CONCERN_008: { message: 'Invalid site or area' },
  CONCERN_009: { message: 'File not found' },
  CONCERN_010: { message: 'Failed to create worker concern' },
  CONCERN_011: { message: 'Settings not found' },
  CONCERN_012: { message: 'Invalid concern kind' },
} as const;

export type ConcernErrorCode = keyof typeof CONCERN_ERROR_MAP;

export function concernHttpError(
  code: ConcernErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(CONCERN_ERROR_MAP, code, options);
}