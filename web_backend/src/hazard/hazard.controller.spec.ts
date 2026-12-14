import 'reflect-metadata';
import { HazardController } from './hazard.controller';
import { hazardsPermission } from '../permissions/permissions';

const HAZARD_SUBJECTS = new Set(['hazards', 'hazard_types']);

function routeHandlers(controller: typeof HazardController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('HazardController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(HazardController)) {
      const handler = (HazardController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(HAZARD_SUBJECTS.has(meta.subject)).toBe(true);
    }
    expect(missing).toEqual([]);
  });
});