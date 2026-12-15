import 'reflect-metadata';
import { EquipmentTypesController } from './equipment-types.controller';
import { InspectionTemplateController } from './inspection-template.controller';

const controllers = [InspectionTemplateController, EquipmentTypesController];

function handlers(controller: new (...args: never[]) => object): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('Inspection OpenAPI metadata', () => {
  for (const Controller of controllers) {
    it(`${Controller.name} handlers declare ApiOperation summaries`, () => {
      const missing: string[] = [];
      for (const name of handlers(Controller)) {
        const handler = (Controller.prototype as Record<string, unknown>)[
          name
        ] as object;
        const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
          | { summary?: string }
          | undefined;
        if (!operation?.summary) {
          missing.push(name);
        }
      }
      expect(missing).toEqual([]);
    });
  }
});