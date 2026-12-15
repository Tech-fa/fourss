import { AuditInstanceStatus } from './entities/audit-instance.entity';

/** Allowed status transitions (D4). */
export const AUDIT_STATUS_TRANSITIONS: Readonly<
  Partial<Record<AuditInstanceStatus, readonly AuditInstanceStatus[]>>
> = {
  [AuditInstanceStatus.DRAFT]: [AuditInstanceStatus.SCHEDULED],
  [AuditInstanceStatus.SCHEDULED]: [
    AuditInstanceStatus.IN_PROGRESS,
    AuditInstanceStatus.POSTPONED,
    AuditInstanceStatus.CANCELLED,
    AuditInstanceStatus.ON_HOLD,
  ],
  [AuditInstanceStatus.POSTPONED]: [
    AuditInstanceStatus.SCHEDULED,
    AuditInstanceStatus.IN_PROGRESS,
    AuditInstanceStatus.CANCELLED,
  ],
  [AuditInstanceStatus.IN_PROGRESS]: [
    AuditInstanceStatus.COMPLETED,
    AuditInstanceStatus.ON_HOLD,
    AuditInstanceStatus.CANCELLED,
  ],
  [AuditInstanceStatus.ON_HOLD]: [
    AuditInstanceStatus.IN_PROGRESS,
    AuditInstanceStatus.CANCELLED,
  ],
  [AuditInstanceStatus.COMPLETED]: [AuditInstanceStatus.IN_PROGRESS],
  [AuditInstanceStatus.REPORT_ISSUED]: [
    AuditInstanceStatus.FOLLOW_UP,
    AuditInstanceStatus.CLOSED,
  ],
  [AuditInstanceStatus.FOLLOW_UP]: [AuditInstanceStatus.CLOSED],
};

export function canTransition(
  from: AuditInstanceStatus,
  to: AuditInstanceStatus,
): boolean {
  const allowed = AUDIT_STATUS_TRANSITIONS[from];
  if (!allowed) {
    return false;
  }
  return allowed.includes(to);
}

/** Statuses where findings and checklist answers are frozen (D5). */
export const AUDIT_FIELDWORK_FROZEN_STATUSES: readonly AuditInstanceStatus[] = [
  AuditInstanceStatus.COMPLETED,
  AuditInstanceStatus.REPORT_ISSUED,
  AuditInstanceStatus.FOLLOW_UP,
  AuditInstanceStatus.CLOSED,
];

export function isFieldworkFrozen(status: AuditInstanceStatus): boolean {
  return AUDIT_FIELDWORK_FROZEN_STATUSES.includes(status);
}