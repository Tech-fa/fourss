import 'reflect-metadata';
import * as en from '../i18n/en/module-labels.json';
import * as fr from '../i18n/fr/module-labels.json';
import * as ar from '../i18n/ar/module-labels.json';
import { OhsOpportunityController } from './ohs-opportunity.controller';
import { ohsOpportunitiesPermission } from '../permissions/permissions';

function routeHandlers(): string[] {
  return Object.getOwnPropertyNames(OhsOpportunityController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (OhsOpportunityController.prototype as Record<string, unknown>)[
        name
      ] === 'function',
  );
}

function assertControllerMetadata() {
  const missingPerm: string[] = [];
  const missingOp: string[] = [];
  for (const name of routeHandlers()) {
    const handler = (OhsOpportunityController.prototype as Record<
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
      expect(perm.subject).toBe(ohsOpportunitiesPermission.subject);
    }
    if (!operation?.summary) {
      missingOp.push(name);
    }
  }
  expect(missingPerm).toEqual([]);
  expect(missingOp).toEqual([]);
}

describe('OhsOpportunityController (AC-6, AC-7)', () => {
  it('declares permissions and OpenAPI summaries on every handler', () => {
    assertControllerMetadata();
  });

  it('has module labels in en, fr and ar', () => {
    expect((en as Record<string, string>).ohs_opportunities).toBeTruthy();
    expect((fr as Record<string, string>).ohs_opportunities).toBeTruthy();
    expect((ar as Record<string, string>).ohs_opportunities).toBeTruthy();
  });
});