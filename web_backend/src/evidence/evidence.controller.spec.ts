import 'reflect-metadata';
import { EvidenceController } from './evidence.controller';
import {
  evidenceLinksPermission,
  evidenceRulesPermission,
} from '../permissions/permissions';

function routeHandlers(
  controller: typeof EvidenceController,
): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('EvidenceController metadata (AC-9)', () => {
  it('declares hasPermission on every handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(EvidenceController)) {
      const handler = (EvidenceController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });

  it('uses evidence_links or evidence_rules subjects', () => {
    const subjects = new Set<string>();
    for (const name of routeHandlers(EvidenceController)) {
      const handler = (EvidenceController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as {
        subject: string;
      };
      subjects.add(meta.subject);
    }
    expect(subjects.has(evidenceLinksPermission.subject)).toBe(true);
    expect(subjects.has(evidenceRulesPermission.subject)).toBe(true);
  });
});