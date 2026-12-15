import 'reflect-metadata';
import { DocumentReviewController } from './document-review.controller';
import { DocumentPermission } from '../permissions/permissions';

function handlers(): string[] {
  return Object.getOwnPropertyNames(
    DocumentReviewController.prototype,
  ).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (DocumentReviewController.prototype as Record<string, unknown>)[
        name
      ] === 'function',
  );
}

describe('DocumentReviewController metadata', () => {
  it('declares hasPermission and ApiOperation on every route handler (AC-10)', () => {
    const missingPermission: string[] = [];
    const missingOperation: string[] = [];
    for (const name of handlers()) {
      const handler = (DocumentReviewController.prototype as Record<string, unknown>)[name] as object;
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

  it('exposes no update or delete review handlers (AC-6)', () => {
    const names = handlers().map((n) => n.toLowerCase());
    expect(names.some((n) => n.includes('updatereview'))).toBe(false);
    expect(names.some((n) => n.includes('deletereview'))).toBe(false);
  });
});