import 'reflect-metadata';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { WorkerConcernsController } from './worker-concerns.controller';
import {
  workerConcernSettingsPermission,
  workerConcernsPermission,
} from '../permissions/permissions';

const SELF_SERVICE = new Set(['create', 'listMy', 'track']);
const ALLOWED = new Set([
  workerConcernsPermission.subject,
  workerConcernSettingsPermission.subject,
]);

function routeHandlers(controller: typeof WorkerConcernsController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('WorkerConcernsController permissions', () => {
  it('declares hasPermission or is self-service on every route handler', () => {
    const missing: string[] = [];
    const unknown: string[] = [];
    for (const name of routeHandlers(WorkerConcernsController)) {
      const handler = (
        WorkerConcernsController.prototype as Record<string, unknown>
      )[name] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (SELF_SERVICE.has(name)) {
        expect(meta).toBeUndefined();
        continue;
      }
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      if (!ALLOWED.has(meta.subject)) {
        unknown.push(`${name}:${meta.subject}`);
      }
    }
    expect(missing).toEqual([]);
    expect(unknown).toEqual([]);
  });

  it('exposes worker_concerns permissions and module labels in en, fr, ar', () => {
    const langs = ['en', 'fr', 'ar'] as const;
    for (const lang of langs) {
      const raw = readFileSync(
        resolve(__dirname, `../i18n/${lang}/module-labels.json`),
        'utf8',
      );
      const labels = JSON.parse(raw) as Record<string, string>;
      expect(labels.worker_concerns).toBeTruthy();
      expect(labels.worker_concern_settings).toBeTruthy();
    }
    expect(workerConcernsPermission.module_included).toBe(true);
    expect(
      workerConcernsPermission.submodules?.some(
        (s) => s.subject === workerConcernSettingsPermission.subject,
      ),
    ).toBe(true);
  });
});