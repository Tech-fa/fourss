import 'reflect-metadata';
import { ImportsController } from './imports.controller';
import { importsPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof ImportsController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('ImportsController metadata (AC-9)', () => {
  it('declares hasPermission on every handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(ImportsController)) {
      const handler = (ImportsController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
      }
      expect(meta?.subject).toBe(importsPermission.subject);
    }
    expect(missing).toEqual([]);
  });
});