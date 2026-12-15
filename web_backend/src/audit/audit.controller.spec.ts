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
});