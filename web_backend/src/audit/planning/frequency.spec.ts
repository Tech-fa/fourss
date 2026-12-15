import {
  AuditPlanningSignalRegistry,
  PlanningSubject,
} from './audit-planning-signal-registry';
import { suggestedIntervalMonths, totalScoreFromSignals } from './frequency';

describe('frequency scoring (AC-4)', () => {
  it('maps total score to interval months (D5)', () => {
    expect(suggestedIntervalMonths(5)).toBe(6);
    expect(suggestedIntervalMonths(3)).toBe(12);
    expect(suggestedIntervalMonths(1)).toBe(24);
    expect(suggestedIntervalMonths(0)).toBe(36);
  });

  it('adds registered signal points for S2 scenario', async () => {
    const registry = new AuditPlanningSignalRegistry();
    registry.register({
      key: 'test',
      labelKey: 'test',
      appliesTo: ['site'],
      points: async () => ({ points: 1, detail: 'extra' }),
    });
    const subject: PlanningSubject = {
      type: 'site',
      siteId: 's2',
      auditProgramId: 'p1',
    };
    const signals = await Promise.all(
      registry.forSubject(subject).map((s) => s.points(subject, new Date())),
    );
    const score = totalScoreFromSignals(signals);
    expect(suggestedIntervalMonths(score)).toBe(24);
  });
});