import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import type { Request } from 'express';
import { UserRequest } from '../permissions/dto';
import { AiCallLogService } from './ai-call-log.service';
import {
  AI_FEATURE_METADATA,
  type AiFeatureMetadata,
} from './ai-feature.decorator';
import { AiFeatureKey } from './ai-features';
import { AiCallLogOutcome } from './entities/ai-call-log.entity';

@Injectable()
export class AiCallLogInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly callLogs: AiCallLogService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const featureMeta = this.reflector.get<AiFeatureMetadata | undefined>(
      AI_FEATURE_METADATA,
      context.getHandler(),
    );
    if (!featureMeta) {
      return next.handle();
    }
    const feature = (
      Array.isArray(featureMeta) ? featureMeta[0] : featureMeta
    ) as AiFeatureKey;
    const request = context.switchToHttp().getRequest<
      Request & {
        user?: UserRequest;
        aiCallLog?: { model: string; id?: string };
        aiRecord?: { type?: string; id?: string };
      }
    >();
    const started = Date.now();
    const route = request.route?.path ?? request.url?.split('?')[0] ?? '';
    const userId = request.user?.id ?? null;
    const client = this.callLogs.clientFromHeaders(request.headers);
    const model =
      request.aiCallLog?.model ??
      this.callLogs.modelFromHeaders(request.headers) ??
      'unreported';

    const recordType = request.aiRecord?.type ?? param(request, 'recordType');
    const recordId = request.aiRecord?.id ?? param(request, 'recordId');
    const logId = uuidv4();
    if (request.aiCallLog) {
      request.aiCallLog.id = logId;
    } else {
      request.aiCallLog = { model, id: logId };
    }

    let outcome = AiCallLogOutcome.SUCCESS;
    let statusCode = 200;

    return next.handle().pipe(
      tap(() => {
        statusCode = context.switchToHttp().getResponse().statusCode || 200;
      }),
      catchError((err) => {
        statusCode =
          err && typeof err === 'object' && 'getStatus' in err &&
          typeof (err as { getStatus: () => number }).getStatus === 'function'
            ? (err as { getStatus: () => number }).getStatus()
            : 500;
        outcome =
          statusCode >= 400 && statusCode < 500
            ? AiCallLogOutcome.REFUSED
            : AiCallLogOutcome.ERROR;
        return throwError(() => err);
      }),
      finalize(() => {
        void this.callLogs.append({
          id: logId,
          feature,
          userId,
          model,
          client,
          httpMethod: request.method,
          route,
          recordType: recordType ?? null,
          recordId: recordId ?? null,
          outcome,
          statusCode,
          durationMs: Date.now() - started,
        });
      }),
    );
  }
}

function param(request: Request, name: string): string | undefined {
  const value = (request.params as Record<string, string | undefined>)?.[name];
  return typeof value === 'string' ? value : undefined;
}