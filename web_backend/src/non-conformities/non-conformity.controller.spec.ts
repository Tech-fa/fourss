import 'reflect-metadata';
import { NonConformityController } from './non-conformity.controller';
import {
  ncCauseCategoriesPermission,
  nonConformityPermission,
} from '../permissions/permissions';

const WI_2030_HANDLERS = new Set([
  'listNcCauseCategories',
  'createNcCauseCategory',
  'updateNcCauseCategory',
  'deleteNcCauseCategory',
  'updateNonConformityExtent',
  'distinctNcCauseCategories',
  'createNcRiskAssessmentReview',
  'deleteNcRiskAssessmentReview',
  'replaceInvestigationParticipants',
  'replaceRcaParticipants',
]);

const PRIVATE_HELPERS = new Set(['exportLocale', 'generatedBy']);

function routeHandlers(): string[] {
  return Object.getOwnPropertyNames(NonConformityController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      !PRIVATE_HELPERS.has(name) &&
      typeof (NonConformityController.prototype as Record<string, unknown>)[
        name
      ] === 'function',
  );
}

describe('NonConformityController metadata (AC-9)', () => {
  it('declares hasPermission on every handler', () => {
    const missing: string[] = [];
    for (const name of routeHandlers()) {
      const handler = (NonConformityController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });

  it('declares ApiOperation summary on WI-2030 handlers', () => {
    const missing: string[] = [];
    for (const name of routeHandlers()) {
      if (!WI_2030_HANDLERS.has(name)) continue;
      const handler = (NonConformityController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      const operation = Reflect.getMetadata('swagger/apiOperation', handler) as
        | { summary?: string }
        | undefined;
      if (!operation?.summary) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });

  it('uses nc_cause_categories permission on cause category CRUD', () => {
    for (const name of [
      'listNcCauseCategories',
      'createNcCauseCategory',
      'updateNcCauseCategory',
      'deleteNcCauseCategory',
    ]) {
      const handler = (NonConformityController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as {
        subject: string;
      };
      expect(meta.subject).toBe(ncCauseCategoriesPermission.subject);
    }
  });

  it('uses non_conformities update on extent and risk review routes', () => {
    for (const name of [
      'updateNonConformityExtent',
      'createNcRiskAssessmentReview',
      'deleteNcRiskAssessmentReview',
    ]) {
      const handler = (NonConformityController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as {
        subject: string;
        actions: string[];
      };
      expect(meta.subject).toBe(nonConformityPermission.subject);
      expect(meta.actions).toContain('update');
    }
  });
});