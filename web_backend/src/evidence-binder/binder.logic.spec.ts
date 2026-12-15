import {
  auditResultLabel,
  isClauseStale,
  isControllingDocumentRecordType,
  pickWorstAuditGrade,
  subtractMonthsFromTorontoDay,
} from './binder.logic';

describe('binder.logic (AC-2)', () => {
  const asOf = Date.parse('2027-01-15T12:00:00.000Z');

  it('classifies document types as controlling documents', () => {
    expect(isControllingDocumentRecordType('document')).toBe(true);
    expect(isControllingDocumentRecordType('document_version')).toBe(true);
    expect(isControllingDocumentRecordType('inspection')).toBe(false);
  });

  it('is not stale when a recent record exists', () => {
    const cutoff = subtractMonthsFromTorontoDay(asOf, 12);
    const latest = cutoff + 24 * 60 * 60 * 1000;
    expect(
      isClauseStale({
        applicable: true,
        latestRecordDateMs: latest,
        staleMonths: 12,
        asOfUtcMs: asOf,
      }),
    ).toBe(false);
  });

  it('is stale with no record in the last 12 months', () => {
    expect(
      isClauseStale({
        applicable: true,
        latestRecordDateMs: Date.parse('2025-01-10T00:00:00.000Z'),
        staleMonths: 12,
        asOfUtcMs: asOf,
      }),
    ).toBe(true);
  });

  it('never marks not-applicable clauses stale', () => {
    expect(
      isClauseStale({
        applicable: false,
        latestRecordDateMs: null,
        staleMonths: 12,
        asOfUtcMs: asOf,
      }),
    ).toBe(false);
  });

  it('picks worst audit grade by sort order', () => {
    const worst = pickWorstAuditGrade([
      { gradeCode: 'observation', sortOrder: 20 },
      { gradeCode: 'minor_nc', sortOrder: 5 },
    ]);
    expect(worst?.gradeCode).toBe('minor_nc');
    expect(auditResultLabel(worst)).toBe('minor_nc');
    expect(auditResultLabel(null)).toBe('conforming');
  });
});