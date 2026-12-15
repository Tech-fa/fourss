import { ExecutionContext, BadRequestException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, of, throwError } from 'rxjs';
import { AiCallLogInterceptor } from './ai-call-log.interceptor';
import { AiCallLogService } from './ai-call-log.service';
import { AiFeatureKey } from './ai-features';
import { AiCallLogOutcome } from './entities/ai-call-log.entity';

describe('AiCallLogInterceptor (AC-4)', () => {
  const reflector = new Reflector();
  const callLogs = {
    append: jest.fn().mockResolvedValue('log-1'),
    clientFromHeaders: jest.fn().mockReturnValue('cursor'),
    modelFromHeaders: jest.fn().mockReturnValue('claude-sonnet'),
  };
  const interceptor = new AiCallLogInterceptor(
    reflector,
    callLogs as unknown as AiCallLogService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(reflector, 'get').mockReturnValue(AiFeatureKey.DOCUMENT_TEXT);
  });

  function context(statusCode = 200) {
    const res = { statusCode };
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          route: { path: '/documents/:id/text' },
          headers: { 'x-ai-model': 'claude-sonnet', 'x-ai-client': 'cursor' },
          user: { id: 'user-1' },
          aiCallLog: { model: 'claude-sonnet' },
          params: { id: 'doc-1' },
        }),
        getResponse: () => res,
      }),
      getHandler: () => () => undefined,
    } as unknown as ExecutionContext;
  }

  it('writes one success row per handled request', async () => {
    await firstValueFrom(
      interceptor.intercept(context(), { handle: () => of({ ok: true }) }),
    );
    await Promise.resolve();
    expect(callLogs.append).toHaveBeenCalledTimes(1);
    expect(callLogs.append).toHaveBeenCalledWith(
      expect.objectContaining({
        feature: AiFeatureKey.DOCUMENT_TEXT,
        userId: 'user-1',
        model: 'claude-sonnet',
        client: 'cursor',
        outcome: AiCallLogOutcome.SUCCESS,
      }),
    );
  });

  it('logs refused client errors', async () => {
    await expect(
      firstValueFrom(
        interceptor.intercept(context(400), {
          handle: () => throwError(() => new BadRequestException()),
        }),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await Promise.resolve();
    expect(callLogs.append).toHaveBeenCalledWith(
      expect.objectContaining({ outcome: AiCallLogOutcome.REFUSED }),
    );
  });
});