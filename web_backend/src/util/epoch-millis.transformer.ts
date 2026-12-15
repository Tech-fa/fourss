import type { ValueTransformer } from 'typeorm';

/**
 * MySQL returns BIGINT as strings; without this, epoch-ms fields break comparisons
 * (certificate status, competence checks, review dates in API responses).
 */
export const epochMillisTransformer: ValueTransformer = {
  to(value: number | null | undefined): number | null | undefined {
    if (value === undefined) {
      return undefined;
    }
    return value ?? null;
  },
  from(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const n = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(n) ? n : null;
  },
};