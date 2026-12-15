import 'reflect-metadata';
import { GapController } from './gap.controller';
import { GapTemplateController } from './gap-template.controller';
import { gapAssessmentsPermission, gapTemplatesPermission } from '../permissions/permissions';

function handlers(controller: new (...args: never[]) => object): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] === 'function',
  );
}

function assertControllerMetadata(controller: new (...args: never[]) => object) {
  const missingPerm: string[] = [];
  const missingOp: string[] = [];
  for (const name of handlers(controller)) {
    const handler = (controller.prototype as Record<string, unknown>)[name] as object;
    const perm = Reflect.getMetadata('hasPermission', handler) as
      | { subject?: string; actions?: string[] }
      | undefined;
    const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
      | { summary?: string }
      | undefined;
    if (!perm?.subject || !perm.actions?.length) {
      missingPerm.push(name);
    } else {
      expect([gapAssessmentsPermission.subject, gapTemplatesPermission.subject]).toContain(
        perm.subject,
      );
    }
    if (!operation?.summary) {
      missingOp.push(name);
    }
  }
  expect(missingPerm).toEqual([]);
  expect(missingOp).toEqual([]);
}

describe('Gap controllers metadata (AC-9)', () => {
  it('GapController routes declare permissions and OpenAPI summaries', () => {
    assertControllerMetadata(GapController);
  });

  it('GapTemplateController routes declare permissions and OpenAPI summaries', () => {
    assertControllerMetadata(GapTemplateController);
  });

  it('permission tree lists gap_assessments with gap_templates submodule', () => {
    expect(gapAssessmentsPermission.submodules?.some(
      (s) => s.subject === gapTemplatesPermission.subject,
    )).toBe(true);
  });
});