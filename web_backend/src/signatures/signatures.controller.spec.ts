import 'reflect-metadata';
import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { SignaturesController } from './signatures.controller';
import { signaturesPermission } from '../permissions/permissions';

function routeHandlers(controller: typeof SignaturesController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        'function',
  );
}

describe('SignaturesController', () => {
  it('declares hasPermission metadata on every route handler (AC-3, AC-8)', () => {
    const missing: string[] = [];
    for (const name of routeHandlers(SignaturesController)) {
      const handler = (SignaturesController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
      }
      expect(meta?.subject).toBe(signaturesPermission.subject);
    }
    expect(missing).toEqual([]);
  });

  it('has no PUT, PATCH or DELETE routes (AC-3)', () => {
    const mutating: string[] = [];
    for (const name of routeHandlers(SignaturesController)) {
      const handler = (SignaturesController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod;
      if (
        method === RequestMethod.PUT ||
        method === RequestMethod.PATCH ||
        method === RequestMethod.DELETE
      ) {
        mutating.push(name);
      }
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBeDefined();
    }
    expect(mutating).toEqual([]);
  });
});