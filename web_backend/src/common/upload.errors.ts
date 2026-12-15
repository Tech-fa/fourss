import { BadRequestException } from '@nestjs/common';
import { catalogHttpError } from './errors/catalog-http-error';

export const UPLOAD_ERROR_MAP = {
  UPLOAD_001: { message: 'This file type is not allowed' },
  UPLOAD_002: { message: 'This file is too large' },
  UPLOAD_003: { message: 'Empty files cannot be uploaded' },
  UPLOAD_004: { message: 'File content does not match its extension' },
  UPLOAD_005: { message: 'Executable files are not allowed' },
  UPLOAD_006: { message: 'Macro-enabled Office documents are not allowed' },
} as const;

export type UploadErrorCode = keyof typeof UPLOAD_ERROR_MAP;

export function uploadHttpError(
  code: UploadErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(UPLOAD_ERROR_MAP, code, options);
}

export function throwUploadError(
  code: UploadErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
): never {
  throw new BadRequestException(uploadHttpError(code, options));
}