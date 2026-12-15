import 'reflect-metadata';
import { EvidenceBinderController } from './evidence-binder.controller';
import { evidenceBinderPermission } from '../permissions/permissions';

function routeHandlers(
  controller: typeof EvidenceBinderController,
): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('EvidenceBinderController metadata (AC-6)', () => {
  it('declares hasPermission on every handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(EvidenceBinderController)) {
      const handler = (
        EvidenceBinderController.prototype as Record<string, unknown>
      )[name] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });

  it('uses evidence_binder subject', () => {
    for (const name of routeHandlers(EvidenceBinderController)) {
      const handler = (
        EvidenceBinderController.prototype as Record<string, unknown>
      )[name] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as {
        subject: string;
      };
      expect(meta.subject).toBe(evidenceBinderPermission.subject);
    }
  });
});