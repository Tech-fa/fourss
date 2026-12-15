import 'reflect-metadata';
import { JobRolesController } from './job-roles.controller';
import { jobRolesPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof JobRolesController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('JobRolesController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(JobRolesController)) {
      const handler = (JobRolesController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(meta.subject).toBe(jobRolesPermission.subject);
    }
    expect(missing).toEqual([]);
  });
});