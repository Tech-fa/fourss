import 'reflect-metadata';
import { PurgeController } from './purge.controller';
import { purgePermission } from '../permissions/permissions';
import { defaultRoles } from '../permissions/permissions';

function routeHandlers(controller: typeof PurgeController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('PurgeController metadata (AC-8, AC-9)', () => {
  it('declares hasPermission on every handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(PurgeController)) {
      const handler = (PurgeController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(meta.subject).toBe(purgePermission.subject);
    }
    expect(missing).toEqual([]);
  });

  it('has no update or delete routes for purge log', () => {
    const names = routeHandlers(PurgeController);
    expect(names).not.toContain('updateLog');
    expect(names).not.toContain('deleteLog');
    expect(names).toContain('listLog');
  });
});

describe('purge permissions (AC-8)', () => {
  it('excludes purge from Observer and only exposes read/delete actions', () => {
    expect(purgePermission.actions).toEqual(['read', 'delete']);
    const observer = defaultRoles.find((r) => r.name === 'Observer');
    expect(observer).toBeTruthy();
    const subjects = observer!.permissions.map((p) => p.subject);
    expect(subjects).not.toContain(purgePermission.subject);
    expect(subjects).not.toContain('users');
  });
});