import 'reflect-metadata';
import { AuditController } from './audit.controller';
import { auditProgramPermission } from '../permissions/permissions';

const NEW_ROUTES = new Set([
  'getAuditProgramCoverage',
  'getAuditFrequencySuggestions',
  'recordAuditFrequencyDecision',
]);

function routeHandlers(): string[] {
  return Object.getOwnPropertyNames(AuditController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (AuditController.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('AuditController coverage routes (AC-6)', () => {
  it('declares permission and metadata on new programme coverage routes', () => {
    const missing: string[] = [];
    for (const name of routeHandlers()) {
      if (!NEW_ROUTES.has(name)) {
        continue;
      }
      const handler = (AuditController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const perm = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
        | { summary?: string }
        | undefined;
      if (
        perm?.subject !== auditProgramPermission.subject ||
        !perm?.actions?.length ||
        !operation?.summary
      ) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });
});