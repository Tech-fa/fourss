import { HttpException, HttpStatus } from '@nestjs/common';

export const RESIDENCY_ERRORS = {
  RESIDENCY_001: {
    status: HttpStatus.NOT_FOUND,
    message: 'Data residency report is not available.',
  },
} as const;

export type ResidencyErrorCode = keyof typeof RESIDENCY_ERRORS;

export function residencyException(code: ResidencyErrorCode): HttpException {
  const def = RESIDENCY_ERRORS[code];
  return new HttpException(
    { error: code, message: def.message },
    def.status,
  );
}