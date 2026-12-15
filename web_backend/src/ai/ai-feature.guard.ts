import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UserRequest } from '../permissions/dto';
import { aiException } from './ai.errors';
import { AiCallLogService } from './ai-call-log.service';
import {
  AI_FEATURE_METADATA,
  type AiFeatureMetadata,
} from './ai-feature.decorator';
import { AiFeatureKey } from './ai-features';
import { AiCallLogOutcome } from './entities/ai-call-log.entity';
import { AiSettingsService } from './ai-settings.service';

@Injectable()
export class AiFeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly settings: AiSettingsService,
    private readonly callLogs: AiCallLogService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const featureMeta = this.reflector.get<AiFeatureMetadata | undefined>(
      AI_FEATURE_METADATA,
      context.getHandler(),
    );
    if (!featureMeta) {
      return true;
    }
    const features = Array.isArray(featureMeta) ? featureMeta : [featureMeta];
    const feature = features[0];
    const request = context.switchToHttp().getRequest<
      Request & { user?: UserRequest; aiCallLog?: { model: string } }
    >();
    const started = Date.now();
    const route = request.route?.path ?? request.url?.split('?')[0] ?? '';
    const userId = request.user?.id ?? null;
    const client = this.callLogs.clientFromHeaders(request.headers);
    const modelHeader = this.callLogs.modelFromHeaders(request.headers);

    const refuse = async (error: ReturnType<typeof aiException>) => {
      const statusCode =
        'getStatus' in error && typeof error.getStatus === 'function'
          ? error.getStatus()
          : 403;
      await this.callLogs.append({
        feature,
        userId,
        model: modelHeader ?? 'unreported',
        client,
        httpMethod: request.method,
        route,
        outcome: AiCallLogOutcome.REFUSED,
        statusCode,
        durationMs: Date.now() - started,
      });
      throw error;
    };

    let anyEnabled = false;
    for (const f of features) {
      if (await this.settings.isFeatureEnabled(f)) {
        anyEnabled = true;
        break;
      }
    }
    if (!anyEnabled) {
      await refuse(aiException('AI_001'));
    }
    if (!modelHeader) {
      await refuse(aiException('AI_002'));
    }
    request.aiCallLog = { model: modelHeader! };
    return true;
  }
}