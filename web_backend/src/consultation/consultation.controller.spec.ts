import 'reflect-metadata';
import { ConsultationController } from './consultation.controller';
import { consultationRecordsPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof ConsultationController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('ConsultationController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(ConsultationController)) {
      const handler = (ConsultationController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(meta.subject).toBe(consultationRecordsPermission.subject);
    }
    expect(missing).toEqual([]);
  });
});