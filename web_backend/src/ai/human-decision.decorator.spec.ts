import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { HumanDecisionGuard } from './human-decision.guard';
import { AiCallLogService } from './ai-call-log.service';

describe('HumanDecisionGuard (AC-9)', () => {
  const reflector = new Reflector();
  const callLogs = {
    modelFromHeaders: jest.fn(),
  } as unknown as AiCallLogService;
  const guard = new HumanDecisionGuard(reflector, callLogs);

  const ctx = {
    switchToHttp: () => ({
      getRequest: () => ({
        headers: { 'x-ai-model': 'agent-model' },
      }),
    }),
    getHandler: () => () => undefined,
  } as unknown as ExecutionContext;

  beforeEach(() => {
    jest.spyOn(reflector, 'get').mockReturnValue(true);
    (callLogs.modelFromHeaders as jest.Mock).mockReturnValue('agent-model');
  });

  it('refuses requests that carry X-AI-Model with AI_005', () => {
    expect(() => guard.canActivate(ctx)).toThrow();
  });

  it('allows human requests without X-AI-Model', () => {
    (callLogs.modelFromHeaders as jest.Mock).mockReturnValue(null);
    expect(guard.canActivate(ctx)).toBe(true);
  });
});