import 'reflect-metadata';
import { HoursWorkedController } from './hours-worked.controller';
import { hoursWorkedPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof HoursWorkedController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('HoursWorkedController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(HoursWorkedController)) {
      const handler = (HoursWorkedController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(meta.subject).toBe(hoursWorkedPermission.subject);
    }
    expect(missing).toEqual([]);
  });
});