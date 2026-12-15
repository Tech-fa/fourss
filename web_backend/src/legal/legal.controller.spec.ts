import 'reflect-metadata';
import * as en from '../i18n/en/module-labels.json';
import * as fr from '../i18n/fr/module-labels.json';
import * as ar from '../i18n/ar/module-labels.json';
import { LegalController } from './legal.controller';
import {
  legalInstrumentsPermission,
  legalPacksPermission,
  legalRegisterPermission,
  legalRequirementsPermission,
  legalTopicsPermission,
  permissionTree,
} from '../permissions/permissions';

const LEGAL_SUBJECTS = new Set([
  legalInstrumentsPermission.subject,
  legalRequirementsPermission.subject,
  legalPacksPermission.subject,
  legalTopicsPermission.subject,
]);

function routeHandlers(): string[] {
  return Object.getOwnPropertyNames(LegalController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (LegalController.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('LegalController (AC-8)', () => {
  it('declares hasPermission on every route handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers()) {
      const handler = (LegalController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      expect(LEGAL_SUBJECTS.has(meta.subject)).toBe(true);
    }
    expect(missing).toEqual([]);
  });

  it('exposes legal_register in permission tree with submodules', () => {
    const tree = Object.values(permissionTree).find(
      (t) => t.subject === legalRegisterPermission.subject,
    );
    expect(tree).toBeDefined();
    expect(tree).toMatchObject({
      subject: legalRegisterPermission.subject,
      submodules: expect.any(Array),
    });
    const subjects = (tree.submodules ?? []).map((s) => s.subject);
    expect(subjects).toEqual([
      legalInstrumentsPermission.subject,
      legalRequirementsPermission.subject,
      legalPacksPermission.subject,
      legalTopicsPermission.subject,
    ]);
  });

  it('has module labels in en, fr and ar', () => {
    for (const subject of [
      'legal_register',
      'legal_instruments',
      'legal_requirements',
      'legal_topics',
      'legal_packs',
    ]) {
      expect((en as Record<string, string>)[subject]).toBeTruthy();
      expect((fr as Record<string, string>)[subject]).toBeTruthy();
      expect((ar as Record<string, string>)[subject]).toBeTruthy();
    }
  });
});