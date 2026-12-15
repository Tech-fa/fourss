export type PlanningSubjectType = 'site' | 'process';

export type PlanningSubject =
  | { type: 'site'; siteId: string; auditProgramId: string }
  | { type: 'process'; processName: string; auditProgramId: string };

export interface PlanningSignalResult {
  points: number;
  detail: string;
}

export interface AuditPlanningSignal {
  key: string;
  labelKey: string;
  appliesTo: PlanningSubjectType[];
  points: (
    subject: PlanningSubject,
    since: Date,
  ) => Promise<PlanningSignalResult>;
}

export class AuditPlanningSignalRegistry {
  private readonly signals: AuditPlanningSignal[] = [];

  register(signal: AuditPlanningSignal): void {
    this.signals.push(signal);
  }

  list(): readonly AuditPlanningSignal[] {
    return this.signals;
  }

  forSubject(subject: PlanningSubject): AuditPlanningSignal[] {
    return this.signals.filter((signal) => signal.appliesTo.includes(subject.type));
  }
}