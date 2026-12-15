import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AiFeatureGuard } from './ai-feature.guard';
import { AiCallLogService } from './ai-call-log.service';
import { AiFeatureKey } from './ai-features';
import { AiSettingsService } from './ai-settings.service';

describe('AiFeatureGuard residency (AC-4)', () => {
  const reflector = new Reflector();

  function guard(enabled: boolean, residencyAck: boolean, dataResidency: string) {
    const settings = {
      isFeatureEnabled: jest.fn().mockImplementation(async () => {
        if (dataResidency === 'ca' && !residencyAck) return false;
        return enabled;
      }),
    };
    return new AiFeatureGuard(
      reflector,
      settings as unknown as AiSettingsService,
      {
        append: jest.fn(),
        clientFromHeaders: jest.fn(),
        modelFromHeaders: jest.fn().mockReturnValue('gpt-test'),
      } as unknown as AiCallLogService,
    );
  }

  function context() {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          route: { path: '/ai/status' },
          url: '/ai/status',
          headers: { 'x-ai-model': 'gpt-test' },
          user: { id: 'u1' },
        }),
      }),
      getHandler: () => () => undefined,
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    jest.spyOn(reflector, 'get').mockReturnValue(AiFeatureKey.DOCUMENT_TEXT);
  });

  it('refuses when DATA_RESIDENCY=CA and acknowledgement missing', async () => {
    const g = guard(true, false, 'ca');
    await expect(g.canActivate(context())).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows when acknowledgement recorded', async () => {
    const g = guard(true, true, 'ca');
    await expect(g.canActivate(context())).resolves.toBe(true);
  });

  it('allows when DATA_RESIDENCY=none without acknowledgement', async () => {
    const g = guard(true, false, 'none');
    await expect(g.canActivate(context())).resolves.toBe(true);
  });
});