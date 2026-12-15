import 'reflect-metadata';
import { SitesController } from './sites.controller';
import { sitesPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof SitesController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('SitesController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(SitesController)) {
      const handler = (SitesController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(meta.subject).toBe(sitesPermission.subject);
    }
    expect(missing).toEqual([]);
  });
});