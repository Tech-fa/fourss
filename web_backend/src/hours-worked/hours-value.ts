import { BadRequestException } from '@nestjs/common';
import { hoursHttpError, type HoursErrorCode } from './hours-worked.errors';

const HOURS_MAX = 10_000_000;
const TWO_DECIMALS = /^\d+(\.\d{1,2})?$/;

export function parseHoursValue(
  value: number | string | undefined | null,
): number {
  if (value === undefined || value === null || value === '') {
    return 0;
  }
  const raw = typeof value === 'number' ? String(value) : value.trim();
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new BadRequestException(hoursHttpError('HOURS_005'));
  }
  if (!TWO_DECIMALS.test(raw)) {
    throw new BadRequestException(hoursHttpError('HOURS_006'));
  }
  if (num > HOURS_MAX) {
    throw new BadRequestException(hoursHttpError('HOURS_007'));
  }
  return Math.round(num * 100) / 100;
}

export function decimalToNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
}

export function hoursFieldErrorCode(err: unknown): HoursErrorCode | null {
  if (!(err instanceof BadRequestException)) {
    return null;
  }
  const response = err.getResponse() as { code?: string };
  if (response?.code && response.code.startsWith('HOURS_')) {
    return response.code as HoursErrorCode;
  }
  return null;
}