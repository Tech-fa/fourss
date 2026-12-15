import { AuditInstanceStatus } from './entities/audit-instance.entity';
import { buildCoverageMatrix } from './coverage';

describe('coverage matrix (AC-2, AC-3)', () => {
  const years = [2027, 2028, 2029];
  const c612 = 'c-612';
  const c72 = 'c-72';
  const c73 = 'c-73';
  const c82 = 'c-82';
  const clauses = [
    {
      id: c612,
      number: '6.1.2',
      title: 'Hazards',
      parentId: null,
      isLeafClause: true,
      applicable: true,
    },
    {
      id: c72,
      number: '7.2',
      title: 'Competence',
      parentId: null,
      isLeafClause: true,
      applicable: true,
    },
    {
      id: c73,
      number: '7.3',
      title: 'Awareness',
      parentId: null,
      isLeafClause: true,
      applicable: false,
    },
    {
      id: c82,
      number: '8.2',
      title: 'Emergency',
      parentId: null,
      isLeafClause: true,
      applicable: true,
    },
  ];

  it('marks clause coverage and summary per AC-2', () => {
    const result = buildCoverageMatrix({
      years,
      clauses,
      sites: [],
      instances: [
        {
          id: 'i-2027',
          status: AuditInstanceStatus.CLOSED,
          year: 2027,
          siteId: null,
          processKey: null,
          auditedClauseIds: [c612],
          plannedClauseIdsFromChecklist: [],
          postponedWithoutDate: false,
        },
        {
          id: 'i-2028',
          status: AuditInstanceStatus.SCHEDULED,
          year: 2028,
          siteId: null,
          processKey: null,
          auditedClauseIds: [],
          plannedClauseIdsFromChecklist: [c72],
          postponedWithoutDate: false,
        },
      ],
      scheduleEntries: [
        {
          id: 'e-2029',
          year: 2029,
          siteId: null,
          process: 'Slice',
          deleted: false,
          plannedClauseIds: [c82],
        },
      ],
    });

    const byNumber = (n: string) =>
      result.clauseRows.find((r) => r.label.startsWith(n))!;

    expect(byNumber('6.1.2').cells[2027]).toBe('audited');
    expect(byNumber('7.2').cells[2028]).toBe('planned');
    expect(byNumber('8.2').cells[2029]).toBe('planned');
    expect(byNumber('6.1.2').cells[2028]).toBe('not_covered');
    expect(result.clauseRows.some((r) => r.label.startsWith('7.3'))).toBe(false);
    expect(result.summary.applicableLeafClauses).toBe(3);
    expect(result.summary.applicableLeafClausesAuditedInCycle).toBe(1);
    expect(result.summary.applicableLeafClauseAuditedPercent).toBe(33.33);
  });

  it('marks site and process rows per AC-3', () => {
    const s1 = 'site-1';
    const s2 = 'site-2';
    const s3 = 'site-3';
    const result = buildCoverageMatrix({
      years,
      clauses: [],
      sites: [
        { id: s1, name: 'S1' },
        { id: s2, name: 'S2' },
        { id: s3, name: 'S3' },
      ],
      instances: [
        {
          id: 'i-s1',
          status: AuditInstanceStatus.COMPLETED,
          year: 2028,
          siteId: s1,
          processKey: 'warehouse',
          auditedClauseIds: [],
          plannedClauseIdsFromChecklist: [],
          postponedWithoutDate: false,
        },
        {
          id: 'i-cancel',
          status: AuditInstanceStatus.CANCELLED,
          year: 2028,
          siteId: s1,
          processKey: 'warehouse',
          auditedClauseIds: [],
          plannedClauseIdsFromChecklist: [],
          postponedWithoutDate: false,
        },
        {
          id: 'i-postponed',
          status: AuditInstanceStatus.POSTPONED,
          year: 2028,
          siteId: s1,
          processKey: 'warehouse',
          auditedClauseIds: [],
          plannedClauseIdsFromChecklist: [],
          postponedWithoutDate: false,
        },
      ],
      scheduleEntries: [
        {
          id: 'e-s2',
          year: 2029,
          siteId: s2,
          process: 'Warehouse',
          deleted: false,
          plannedClauseIds: [],
        },
        {
          id: 'e-dup',
          year: 2027,
          siteId: null,
          process: ' warehouse ',
          deleted: false,
          plannedClauseIds: [],
        },
      ],
    });

    const siteRow = (id: string) => result.siteRows.find((r) => r.key === id)!;
    expect(siteRow(s1).cells[2028]).toBe('audited');
    expect(siteRow(s2).cells[2029]).toBe('planned');
    expect(siteRow(s3).cells[2027]).toBe('not_covered');
    expect(result.processRows).toHaveLength(1);
    expect(result.processRows[0].label).toBe('Warehouse');
  });
});