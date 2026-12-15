import 'reflect-metadata';
import { DocumentController } from './document.controller';
import { DocumentPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof DocumentController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] === 'function',
  );
}

const VERSION_CHANGE_HANDLERS = new Set([
  'createNewVersion',
  'uploadVersionFile',
  'uploadVersionEditorContent',
  'uploadVersionChecklist',
  'getVersionContent',
]);

describe('DocumentController version metadata', () => {
  it('declares hasPermission and ApiOperation on version change handlers', () => {
    const missingPermission: string[] = [];
    const missingOperation: string[] = [];
    for (const name of routeHandlers(DocumentController)) {
      if (!VERSION_CHANGE_HANDLERS.has(name)) {
        continue;
      }
      const handler = (DocumentController.prototype as Record<string, unknown>)[name] as object;
      const permission = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string }
        | undefined;
      if (permission?.subject !== DocumentPermission.subject) {
        missingPermission.push(name);
      }
      const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
        | { summary?: string }
        | undefined;
      if (!operation?.summary) {
        missingOperation.push(name);
      }
    }
    expect(missingPermission).toEqual([]);
    expect(missingOperation).toEqual([]);
  });
});