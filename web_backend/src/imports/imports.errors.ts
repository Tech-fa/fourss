import { catalogHttpError } from '../common/errors/catalog-http-error';

export const IMPORT_ERROR_MAP = {
  IMPORT_001: { message: 'Unknown import kind' },
  IMPORT_002: { message: 'File exceeds the 5 MB limit' },
  IMPORT_003: { message: 'File exceeds the 2,000 row limit' },
  IMPORT_004: { message: 'Required column is missing from the file' },
  IMPORT_005: { message: 'Unknown column in the file' },
  IMPORT_006: { message: 'The file has no data rows' },
  IMPORT_007: { message: 'Import batch not found' },
  IMPORT_008: { message: 'Import batch is not in preview status' },
  IMPORT_009: { message: 'Import batch has expired' },
  IMPORT_010: { message: 'Import batch has row errors and cannot be committed' },
  IMPORT_011: { message: 'Only the user who created this import may commit or discard it' },
  IMPORT_012: { message: 'File type is not allowed' },
  IMPORT_013: { message: 'Duplicate value in file' },
  IMPORT_014: { message: 'Invalid email address' },
  IMPORT_015: { message: 'Unknown team' },
  IMPORT_016: { message: 'Unknown role' },
  IMPORT_017: { message: 'You may not assign this role' },
  IMPORT_018: { message: 'Unknown job role' },
  IMPORT_019: { message: 'Unknown site' },
  IMPORT_020: { message: 'Manager was not found in the file or the system' },
  IMPORT_021: { message: 'Manager chain cannot loop' },
  IMPORT_022: { message: 'Required field is empty' },
  IMPORT_023: { message: 'Invalid boolean value' },
  IMPORT_024: { message: 'Invalid date' },
  IMPORT_025: { message: 'Invalid time zone' },
  IMPORT_026: { message: 'active_to must be on or after active_from' },
  IMPORT_027: { message: 'Only one main office is allowed' },
  IMPORT_028: { message: 'Unknown site type' },
  IMPORT_029: { message: 'Site area already exists under this site' },
  IMPORT_030: { message: 'Duplicate site code in file' },
  IMPORT_031: { message: 'Duplicate site name in file' },
  IMPORT_032: { message: 'Duplicate job role name in file' },
  IMPORT_033: { message: 'Invalid job role category' },
  IMPORT_034: { message: 'Unknown owner email' },
} as const;

export type ImportErrorCode = keyof typeof IMPORT_ERROR_MAP;

export function importHttpError(
  code: ImportErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(IMPORT_ERROR_MAP, code, options);
}