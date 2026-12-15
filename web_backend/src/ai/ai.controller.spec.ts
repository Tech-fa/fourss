import 'reflect-metadata';
import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { AiController } from './ai.controller';

function handlers() {
  return Object.getOwnPropertyNames(AiController.prototype).filter(
    (name) =>
      name !== 'constructor' &&
      typeof (AiController.prototype as Record<string, unknown>)[name] === 'function',
  );
}

describe('AiController (AC-2, AC-5, AC-12)', () => {
  it('declares OpenAPI and permissions on every route except status', () => {
    const source = readFileSync(join(__dirname, 'ai.controller.ts'), 'utf8');
    expect(source).toContain("@ApiTags('AI')");
    const missing: string[] = [];
    for (const name of handlers()) {
      const handler = (AiController.prototype as Record<string, unknown>)[name] as object;
      const permission = Reflect.getMetadata('hasPermission', handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      const slice = source.split(new RegExp(`\\s${name}\\(`))[0] ?? '';
      if (!slice.includes('@ApiOperation')) missing.push(`${name}:operation`);
      if (name === 'status') {
        if (permission?.subject) missing.push(`${name}:should-not-have-permission`);
        continue;
      }
      if (!permission?.subject || !permission.actions?.length) {
        missing.push(`${name}:permission`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has no mutating routes on ai_call_logs', () => {
    const aiDir = join(__dirname);
    const offenders: string[] = [];
  for (const file of ['ai.service.ts', 'ai-call-log.service.ts', 'ai.controller.ts']) {
      const source = readFileSync(join(aiDir, file), 'utf8');
      if (/callLogRepository\.(update|delete|remove)/.test(source)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
    for (const name of handlers()) {
      const handler = (AiController.prototype as Record<string, unknown>)[name] as object;
      const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod;
      const path = Reflect.getMetadata(PATH_METADATA, handler) as string;
      if (path === 'call-logs' && method !== RequestMethod.GET) {
        offenders.push(`handler ${name}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});