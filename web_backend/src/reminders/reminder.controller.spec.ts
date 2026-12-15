import 'reflect-metadata';
import { ReminderController } from './reminder.controller';
import { remindersPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof ReminderController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('ReminderController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(ReminderController)) {
      const handler = (ReminderController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (
        !meta?.subject ||
        !meta.actions?.length ||
        meta.subject !== remindersPermission.subject
      ) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });
});