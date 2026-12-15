import { catalogHttpError } from '../common/errors/catalog-http-error';

export const EXPORT_ERROR_MAP = {
  EXPORT_001: {
    message: 'Too many rows to export. Narrow your filters and try again.',
  },
  EXPORT_002: { message: 'Export rendering failed.' },
  EXPORT_003: { message: 'Export format is not supported for this register.' },
} as const;

export type ExportErrorCode = keyof typeof EXPORT_ERROR_MAP;

export function exportHttpError(
  code: ExportErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(EXPORT_ERROR_MAP, code, options);
}