import { BadRequestException, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AiFeatureGuard } from './ai-feature.guard';
import { AiCallLogService } from './ai-call-log.service';
import { AiFeatureKey } from './ai-features';
import { AiSettingsService } from './ai-settings.service';
import { AiCallLogOutcome } from './entities/ai-call-log.entity';

describe('AiFeatureGuard (AC-2)', () => {
  const reflector = new Reflector();
  let settings: jest.Mocked<Pick<AiSettingsService, 'isFeatureEnabled'>>;
  let callLogs: jest.Mocked<Pick<AiCallLogService, 'append' | 'clientFromHeaders' | 'modelFromHeaders'>>;
  let guard: AiFeatureGuard;

  beforeEach(() => {
    settings = { isFeatureEnabled: jest.fn() };
    callLogs = {
      append: jest.fn().mockResolvedValue('log-1'),
      clientFromHeaders: jest.fn().mockReturnValue(null),
      modelFromHeaders: jest.fn().mockReturnValue('gpt-test'),
    };
    guard = new AiFeatureGuard(
      reflector,
      settings as unknown as AiSettingsService,
      callLogs as unknown as AiCallLogService,
    );
    jest.spyOn(reflector, 'get').mockReturnValue(AiFeatureKey.CLAUSE_SUGGESTIONS);
  });

  function context(headers: Record<string, string> = { 'x-ai-model': 'gpt-test' }) {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          route: { path: '/ai/records/:recordType/:recordId/context' },
          url: '/ai/records/document/d1/context',
          headers,
          user: { id: 'u1' },
        }),
      }),
      getHandler: () => () => undefined,
    } as unknown as ExecutionContext;
  }

  it('refuses when envLocked via settings service', async () => {
    settings.isFeatureEnabled.mockResolvedValue(false);
    await expect(guard.canActivate(context())).rejects.toBeInstanceOf(ForbiddenException);
    expect(callLogs.append).toHaveBeenCalledWith(
      expect.objectContaining({
        outcome: AiCallLogOutcome.REFUSED,
        statusCode: 403,
      }),
    );
  });

  it('refuses when installation disabled', async () => {
    settings.isFeatureEnabled.mockResolvedValue(false);
    await expect(guard.canActivate(context())).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuses when feature disabled in list', async () => {
    settings.isFeatureEnabled.mockResolvedValue(false);
    await expect(guard.canActivate(context())).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuses when X-AI-Model is missing', async () => {
    settings.isFeatureEnabled.mockResolvedValue(true);
    callLogs.modelFromHeaders.mockReturnValue(null);
    await expect(guard.canActivate(context({}))).rejects.toBeInstanceOf(BadRequestException);
    expect(callLogs.append).toHaveBeenCalledWith(
      expect.objectContaining({ outcome: AiCallLogOutcome.REFUSED }),
    );
  });

  it('allows when feature on and model present', async () => {
    settings.isFeatureEnabled.mockResolvedValue(true);
    await expect(guard.canActivate(context())).resolves.toBe(true);
  });
});