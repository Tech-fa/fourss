import 'reflect-metadata';
import { ContractorsController } from './contractors.controller';
import { contractorsPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof ContractorsController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('ContractorsController permissions', () => {
  it('declares hasPermission metadata on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(ContractorsController)) {
      const handler = (ContractorsController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(meta.subject).toBe(contractorsPermission.subject);
    }
    expect(missing).toEqual([]);
  });
});