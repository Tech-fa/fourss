import 'reflect-metadata';
import { RiskController } from './risk.controller';
import {
  riskActivityPermission,
  riskAssessmentPermission,
  riskFactorPermission,
  riskOperationalControlPermission,
  riskPermission,
  riskRangePermission,
  riskSettingPermission,
  riskTypesPermission,
} from '../permissions/permissions';

const RISK_PERMISSION_SUBJECTS = new Set([
  riskSettingPermission.subject,
  riskFactorPermission.subject,
  riskRangePermission.subject,
  riskTypesPermission.subject,
  riskActivityPermission.subject,
  riskAssessmentPermission.subject,
  riskPermission.subject,
  riskOperationalControlPermission.subject,
]);

function routeHandlers(controller: typeof RiskController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('RiskController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    const unknownSubject: string[] = [];
    for (const name of routeHandlers(RiskController)) {
      const handler = (RiskController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      if (!RISK_PERMISSION_SUBJECTS.has(meta.subject)) {
        unknownSubject.push(`${name}:${meta.subject}`);
      }
    }
    expect(missing).toEqual([]);
    expect(unknownSubject).toEqual([]);
  });
});