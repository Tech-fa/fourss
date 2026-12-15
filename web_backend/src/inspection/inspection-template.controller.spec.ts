import 'reflect-metadata';
import * as en from '../i18n/en/module-labels.json';
import * as fr from '../i18n/fr/module-labels.json';
import * as ar from '../i18n/ar/module-labels.json';
import { EquipmentTypesController } from './equipment-types.controller';
import { InspectionTemplateController } from './inspection-template.controller';
import {
  equipmentTypesPermission,
  inspectionTemplatesPermission,
} from '../permissions/permissions';

function handlers(controller: new (...args: never[]) => object): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

function scanController(
  controller: new (...args: never[]) => object,
  expectedSubject: string,
  publishRoutes: Set<string>,
) {
  const missingPerm: string[] = [];
  const missingOp: string[] = [];
  for (const name of handlers(controller)) {
    const handler = (controller.prototype as Record<string, unknown>)[
      name
    ] as object;
    const perm = Reflect.getMetadata('hasPermission', handler) as
      | { subject?: string; actions?: string[] }
      | undefined;
    const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
      | { summary?: string }
      | undefined;
    if (!perm?.subject || !perm.actions?.length) {
      missingPerm.push(name);
    } else {
      expect(perm.subject).toBe(expectedSubject);
      if (publishRoutes.has(name)) {
        expect(perm.actions).toContain('publish');
      }
    }
    if (!operation?.summary) {
      missingOp.push(name);
    }
  }
  expect(missingPerm).toEqual([]);
  expect(missingOp).toEqual([]);
}

describe('InspectionTemplateController (AC-7)', () => {
  it('declares permissions and OpenAPI summaries on every handler', () => {
    scanController(
      InspectionTemplateController,
      inspectionTemplatesPermission.subject,
      new Set(['publish', 'retire']),
    );
    scanController(
      EquipmentTypesController,
      equipmentTypesPermission.subject,
      new Set(),
    );
  });

  it('has module labels in en, fr and ar', () => {
    expect((en as Record<string, string>).inspection_templates).toBeTruthy();
    expect((fr as Record<string, string>).inspection_templates).toBeTruthy();
    expect((ar as Record<string, string>).inspection_templates).toBeTruthy();
    expect((en as Record<string, string>).equipment_types).toBeTruthy();
  });
});