import 'reflect-metadata';
import { InboxController } from './inbox.controller';

const SWAGGER_API_OPERATION = 'swagger/apiOperation';
const SWAGGER_API_TAGS = 'swagger/apiUseTags';
import { inboxPermission } from '../permissions/permissions';

function handlers(): string[] {
  return Object.getOwnPropertyNames(InboxController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (InboxController.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('InboxController metadata (AC-4, AC-6)', () => {
  it('declares permissions, swagger tags, and operation summaries', () => {
    const missingPermission: string[] = [];
    const missingOperation: string[] = [];
    for (const name of handlers()) {
      const handler = (InboxController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const permission = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (
        permission?.subject !== inboxPermission.subject ||
        !permission.actions?.includes('read')
      ) {
        missingPermission.push(name);
      }
      const operation = Reflect.getMetadata(
        SWAGGER_API_OPERATION,
        handler,
      ) as { summary?: string } | undefined;
      if (!operation?.summary) {
        missingOperation.push(name);
      }
    }
    const tags = Reflect.getMetadata(
      SWAGGER_API_TAGS,
      InboxController,
    ) as string[] | undefined;
    expect(tags).toEqual(['Inbox']);
    expect(missingPermission).toEqual([]);
    expect(missingOperation).toEqual([]);
  });
});