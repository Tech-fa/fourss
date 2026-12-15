import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { aiException } from './ai.errors';
import { AiCallLogService } from './ai-call-log.service';
import { HUMAN_DECISION_METADATA } from './human-decision.decorator';

@Injectable()
export class HumanDecisionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly callLogs: AiCallLogService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const human = this.reflector.get<boolean | undefined>(
      HUMAN_DECISION_METADATA,
      context.getHandler(),
    );
    if (!human) {
      return true;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const model = this.callLogs.modelFromHeaders(request.headers);
    if (model) {
      throw aiException('AI_005');
    }
    return true;
  }
}