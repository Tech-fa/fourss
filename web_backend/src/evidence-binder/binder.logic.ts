import {
  EVIDENCE_RECORD_DOCUMENT,
  EVIDENCE_RECORD_DOCUMENT_VERSION,
} from '../evidence/evidence-record-types';

export function isControllingDocumentRecordType(recordType: string): boolean {
  return (
    recordType === EVIDENCE_RECORD_DOCUMENT ||
    recordType === EVIDENCE_RECORD_DOCUMENT_VERSION
  );
}

/** Start of day in America/Toronto for a UTC instant (ms). */
export function torontoStartOfDayMs(utcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(utcMs));
  const y = Number(parts.find((p) => p.type === 'year')?.value);
  const m = Number(parts.find((p) => p.type === 'month')?.value);
  const d = Number(parts.find((p) => p.type === 'day')?.value);
  return Date.UTC(y, m - 1, d);
}

export function subtractMonthsFromTorontoDay(
  utcMs: number,
  months: number,
): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(utcMs));
  let y = Number(parts.find((p) => p.type === 'year')?.value);
  let m = Number(parts.find((p) => p.type === 'month')?.value);
  const d = Number(parts.find((p) => p.type === 'day')?.value);
  m -= months;
  while (m <= 0) {
    m += 12;
    y -= 1;
  }
  return Date.UTC(y, m - 1, d);
}

export function isClauseStale(params: {
  applicable: boolean;
  latestRecordDateMs: number | null;
  staleMonths: number;
  asOfUtcMs: number;
}): boolean {
  if (!params.applicable) {
    return false;
  }
  if (params.latestRecordDateMs == null) {
    return true;
  }
  const cutoff = subtractMonthsFromTorontoDay(params.asOfUtcMs, params.staleMonths);
  return params.latestRecordDateMs < cutoff;
}

export type AuditGradePick = {
  gradeCode: string;
  sortOrder: number;
};

export function pickWorstAuditGrade(
  grades: AuditGradePick[],
): { gradeCode: string } | null {
  if (grades.length === 0) {
    return null;
  }
  const worst = grades.reduce((a, b) =>
    a.sortOrder <= b.sortOrder ? a : b,
  );
  return { gradeCode: worst.gradeCode };
}

export function auditResultLabel(
  worst: { gradeCode: string } | null,
): string {
  return worst?.gradeCode ?? 'conforming';
}