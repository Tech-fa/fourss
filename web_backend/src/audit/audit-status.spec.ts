import {
  AUDIT_STATUS_TRANSITIONS,
  canTransition,
} from './audit-status';
import { AuditInstanceStatus } from './entities/audit-instance.entity';

const D4_ALLOWED: Array<[AuditInstanceStatus, AuditInstanceStatus]> = [
  [AuditInstanceStatus.DRAFT, AuditInstanceStatus.SCHEDULED],
  [AuditInstanceStatus.SCHEDULED, AuditInstanceStatus.IN_PROGRESS],
  [AuditInstanceStatus.SCHEDULED, AuditInstanceStatus.POSTPONED],
  [AuditInstanceStatus.SCHEDULED, AuditInstanceStatus.CANCELLED],
  [AuditInstanceStatus.SCHEDULED, AuditInstanceStatus.ON_HOLD],
  [AuditInstanceStatus.POSTPONED, AuditInstanceStatus.SCHEDULED],
  [AuditInstanceStatus.POSTPONED, AuditInstanceStatus.IN_PROGRESS],
  [AuditInstanceStatus.POSTPONED, AuditInstanceStatus.CANCELLED],
  [AuditInstanceStatus.IN_PROGRESS, AuditInstanceStatus.COMPLETED],
  [AuditInstanceStatus.IN_PROGRESS, AuditInstanceStatus.ON_HOLD],
  [AuditInstanceStatus.IN_PROGRESS, AuditInstanceStatus.CANCELLED],
  [AuditInstanceStatus.ON_HOLD, AuditInstanceStatus.IN_PROGRESS],
  [AuditInstanceStatus.ON_HOLD, AuditInstanceStatus.CANCELLED],
  [AuditInstanceStatus.COMPLETED, AuditInstanceStatus.IN_PROGRESS],
  [AuditInstanceStatus.REPORT_ISSUED, AuditInstanceStatus.FOLLOW_UP],
  [AuditInstanceStatus.REPORT_ISSUED, AuditInstanceStatus.CLOSED],
  [AuditInstanceStatus.FOLLOW_UP, AuditInstanceStatus.CLOSED],
];

const ALL_STATUSES = Object.values(AuditInstanceStatus);

describe('audit-status transitions (AC-4)', () => {
  it('allows exactly the D4 pairs', () => {
    for (const from of ALL_STATUSES) {
      for (const to of ALL_STATUSES) {
        const expected = D4_ALLOWED.some(([f, t]) => f === from && t === to);
        expect(canTransition(from, to)).toBe(expected);
      }
    }
  });

  it('documents every D4 pair in the transition table', () => {
    for (const [from, to] of D4_ALLOWED) {
      expect(AUDIT_STATUS_TRANSITIONS[from]).toContain(to);
    }
    expect(D4_ALLOWED).toHaveLength(
      Object.values(AUDIT_STATUS_TRANSITIONS).reduce(
        (n, arr) => n + (arr?.length ?? 0),
        0,
      ),
    );
  });
});