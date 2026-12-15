import 'reflect-metadata';
import * as en from '../i18n/en/module-labels.json';
import * as fr from '../i18n/fr/module-labels.json';
import * as ar from '../i18n/ar/module-labels.json';
import { OhsMeetingsController } from './ohs-meetings.controller';
import { ohsMeetingsPermission } from '../permissions/permissions';

function routeHandlers(): string[] {
  return Object.getOwnPropertyNames(OhsMeetingsController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (OhsMeetingsController.prototype as Record<string, unknown>)[
        name
      ] === 'function',
  );
}

describe('OhsMeetingsController (AC-8)', () => {
  it('declares permissions and OpenAPI summaries on every handler', () => {
    const missingPerm: string[] = [];
    const missingOp: string[] = [];
    for (const name of routeHandlers()) {
      const handler = (OhsMeetingsController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      const perm = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
        | { summary?: string }
        | undefined;
      if (!perm?.subject || !perm.actions?.length) {
        missingPerm.push(name);
      } else {
        expect(perm.subject).toBe(ohsMeetingsPermission.subject);
      }
      if (!operation?.summary) {
        missingOp.push(name);
      }
    }
    expect(missingPerm).toEqual([]);
    expect(missingOp).toEqual([]);
  });

  it('has module labels in en, fr and ar', () => {
    expect((en as Record<string, string>).ohs_meetings).toBeTruthy();
    expect((fr as Record<string, string>).ohs_meetings).toBeTruthy();
    expect((ar as Record<string, string>).ohs_meetings).toBeTruthy();
  });
});