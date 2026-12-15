export type CompetenceRecordKind =
  | 'training'
  | 'lead_auditor_certificate'
  | 'auditor_certificate'
  | 'evaluation';

export type EvaluationResult =
  | 'satisfactory'
  | 'needs_improvement'
  | 'unsatisfactory';

export type CompetenceRecordLike = {
  kind: CompetenceRecordKind;
  issuedOn?: number | null;
  expiresOn?: number | null;
  result?: EvaluationResult | null;
  deleted?: boolean;
};

/** Start of UTC day for a timestamp (ms). */
function startOfUtcDay(ts: number): number {
  const d = new Date(ts);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function certificateValidOn(
  record: CompetenceRecordLike,
  referenceDate: number,
): boolean {
  if (record.deleted) return false;
  if (record.kind !== 'lead_auditor_certificate') return false;
  const day = startOfUtcDay(referenceDate);
  if (record.issuedOn != null && startOfUtcDay(record.issuedOn) > day) {
    return false;
  }
  if (record.expiresOn == null) {
    return true;
  }
  return startOfUtcDay(record.expiresOn) >= day;
}

function latestEvaluation(
  records: CompetenceRecordLike[],
): CompetenceRecordLike | null {
  const evaluations = records.filter(
    (r) => !r.deleted && r.kind === 'evaluation',
  );
  if (!evaluations.length) return null;
  evaluations.sort((a, b) => {
    const aDate = a.issuedOn ?? 0;
    const bDate = b.issuedOn ?? 0;
    return bDate - aDate;
  });
  return evaluations[0] ?? null;
}

export function isCompetentLead(
  records: CompetenceRecordLike[],
  referenceDate: number,
): boolean {
  const hasValidCert = records.some((r) =>
    certificateValidOn(r, referenceDate),
  );
  if (!hasValidCert) {
    return false;
  }
  const latest = latestEvaluation(records);
  if (latest?.result === 'unsatisfactory') {
    return false;
  }
  return true;
}