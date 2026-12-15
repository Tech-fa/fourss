import 'reflect-metadata';
import { AuditController } from './audit.controller';
import { auditProgramPermission } from '../permissions/permissions';

const NEW_ROUTES = new Set([
  'getAuditProgramCoverage',
  'getAuditFrequencySuggestions',
  'recordAuditFrequencyDecision',
]);

const WI_2025_HANDLERS = new Set([
  'getAuditSettings',
  'updateAuditSettings',
  'getPersonnelCompetence',
  'createCompetenceRecord',
  'updateCompetenceRecord',
  'deleteCompetenceRecord',
]);

function routeHandlers(): string[] {
  return Object.getOwnPropertyNames(AuditController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (AuditController.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('AuditController metadata', () => {
  it('declares permission and metadata on programme coverage routes', () => {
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

  it('declares hasPermission on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers()) {
      const handler = (AuditController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });

  it('declares ApiOperation summary on WI-2025 handlers (AC-6)', () => {
    const missing: string[] = [];
    for (const name of routeHandlers()) {
      if (!WI_2025_HANDLERS.has(name)) continue;
      const handler = (AuditController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
        | { summary?: string }
        | undefined;
      if (!operation?.summary) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });
});