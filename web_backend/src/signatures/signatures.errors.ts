import { catalogHttpError } from '../common/errors/catalog-http-error';

export const SIGNATURE_ERROR_MAP = {
  SIGNATURE_001: { message: 'Signatures cannot be changed or removed' },
  SIGNATURE_002: { message: 'Signature record not found' },
  SIGNATURE_003: { message: 'Drawn signatures must be a PNG data URL' },
  SIGNATURE_004: { message: 'Drawn signature image is too large' },
  SIGNATURE_005: { message: 'Typed signatures require a name' },
  SIGNATURE_006: { message: 'Unknown signature record type' },
  SIGNATURE_007: { message: 'Meaning is not allowed for this record type' },
  SIGNATURE_008: { message: 'Direct signing is not allowed for this record type' },
  SIGNATURE_009: { message: 'Signer not found' },
  SIGNATURE_010: { message: 'Record not found' },
} as const;

export type SignatureErrorCode = keyof typeof SIGNATURE_ERROR_MAP;

export function signatureHttpError(
  code: SignatureErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(SIGNATURE_ERROR_MAP, code, options);
}