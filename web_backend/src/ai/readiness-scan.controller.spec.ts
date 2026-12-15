import 'reflect-metadata';
import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { ForbiddenException } from '@nestjs/common';
import { AiFeatureGuard } from './ai-feature.guard';
import { AiFeatureKey } from './ai-features';
import { ReadinessScanController } from './readiness-scan.controller';

function handlers() {
  return Object.getOwnPropertyNames(ReadinessScanController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (ReadinessScanController.prototype as Record<string, unknown>)[
        name
      ] === 'function',
  );
}

describe('ReadinessScanController (AC-6, AC-8)', () => {
  it('declares OpenAPI and permissions on every route', () => {
    const source = readFileSync(
      join(__dirname, 'readiness-scan.controller.ts'),
      'utf8',
    );
    expect(source).toContain("@ApiTags('AI')");
    const missing: string[] = [];
    for (const name of handlers()) {
      const handler = (ReadinessScanController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      const permission = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      const slice = source.split(new RegExp(`\\s${name}\\(`))[0] ?? '';
      if (!slice.includes('@ApiOperation')) missing.push(`${name}:operation`);
      if (!permission?.subject || !permission.actions?.length) {
        missing.push(`${name}:permission`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('marks AI routes with AiFeature where required', () => {
    const aiRoutes = ['context', 'postFindings', 'complete'];
    for (const name of aiRoutes) {
      const handler = (ReadinessScanController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      expect(Reflect.getMetadata('ai:feature', handler)).toBe('readiness_scan');
    }
    const decide = (ReadinessScanController.prototype as Record<
      string,
      unknown
    >).decide as object;
    expect(Reflect.getMetadata('ai:human_decision', decide)).toBe(true);
  });

  it('AC-6: refuses AI routes when readiness_scan is disabled', async () => {
    const settings = {
      isFeatureEnabled: jest.fn(async (f: AiFeatureKey) => f !== AiFeatureKey.READINESS_SCAN),
    };
    const callLogs = {
      clientFromHeaders: jest.fn(),
      modelFromHeaders: jest.fn(() => 'test-model'),
      append: jest.fn(),
    };
    const handler = (ReadinessScanController.prototype as Record<string, unknown>)
      .context;
    const guard = new AiFeatureGuard(
      {
        get: (_key: string, h: unknown) =>
          h === handler ? AiFeatureKey.READINESS_SCAN : undefined,
      } as never,
      settings as never,
      callLogs as never,
    );
    const ctx = {
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          route: { path: '/ai/readiness-scans/:id/context' },
          url: '/ai/readiness-scans/x/context',
          user: { id: 'u1' },
          headers: { 'x-ai-model': 'test-model' },
        }),
      }),
    };
    await expect(guard.canActivate(ctx as never)).rejects.toBeInstanceOf(ForbiddenException);
    expect(callLogs.append).toHaveBeenCalled();
  });

  it('has no mutating routes outside documented handlers', () => {
    for (const name of handlers()) {
      const handler = (ReadinessScanController.prototype as Record<
        string,
        unknown
      >)[name] as object;
      const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod;
      const path = Reflect.getMetadata(PATH_METADATA, handler) as string;
      expect(path).toBeTruthy();
      if (name === 'list' || name === 'get' || name === 'context') {
        expect(method).toBe(RequestMethod.GET);
      }
    }
  });
});