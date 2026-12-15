import 'reflect-metadata';
import { AuditController } from './audit.controller';
function handlers(controller: typeof AuditController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

const WI_2025_HANDLERS = new Set([
  'getAuditSettings',
  'updateAuditSettings',
  'getPersonnelCompetence',
  'createCompetenceRecord',
  'updateCompetenceRecord',
  'deleteCompetenceRecord',
]);

describe('AuditController metadata', () => {
  it('declares hasPermission on every route handler', () => {
    const missing: string[] = [];
    for (const name of handlers(AuditController)) {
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
    for (const name of handlers(AuditController)) {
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