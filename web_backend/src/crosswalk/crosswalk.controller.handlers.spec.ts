import 'reflect-metadata';
import { CrosswalkController } from './crosswalk.controller';
import { standardCrosswalksPermission } from '../permissions/permissions';

function handlers(controller: typeof CrosswalkController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('CrosswalkController metadata (AC-8)', () => {
  it('declares hasPermission on every route handler', () => {
    const missing: string[] = [];
    for (const name of handlers(CrosswalkController)) {
      const handler = (CrosswalkController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(meta.subject).toBe(standardCrosswalksPermission.subject);
    }
    expect(missing).toEqual([]);
  });
});