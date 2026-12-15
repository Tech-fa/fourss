import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { AiFeatureKey } from './ai-features';
import { AiCallLog, AiCallLogOutcome } from './entities/ai-call-log.entity';

export type AiCallLogInput = {
  id?: string;
  feature: AiFeatureKey;
  userId: string | null;
  model: string;
  client: string | null;
  httpMethod: string;
  route: string;
  recordType?: string | null;
  recordId?: string | null;
  outcome: AiCallLogOutcome;
  statusCode: number;
  durationMs: number;
  calledAt?: number;
};

const UNREPORTED_MODEL = 'unreported';
const MAX_MODEL_LEN = 128;
const MAX_CLIENT_LEN = 128;

@Injectable()
export class AiCallLogService {
  constructor(
    @InjectRepository(AiCallLog)
    private readonly callLogRepository: Repository<AiCallLog>,
  ) {}

  async append(input: AiCallLogInput): Promise<string> {
    const now = Date.now();
    const id = input.id ?? uuidv4();
    const row = this.callLogRepository.create({
      id,
      feature: input.feature,
      userId: input.userId,
      model: trimField(input.model || UNREPORTED_MODEL, MAX_MODEL_LEN),
      client: input.client
        ? trimField(input.client, MAX_CLIENT_LEN)
        : null,
      httpMethod: input.httpMethod.slice(0, 8),
      route: input.route.slice(0, 255),
      recordType: input.recordType ?? null,
      recordId: input.recordId ?? null,
      outcome: input.outcome,
      statusCode: input.statusCode,
      durationMs: Math.max(0, Math.floor(input.durationMs)),
      calledAt: input.calledAt ?? now,
      createdAt: now,
    });
    await this.callLogRepository.save(row);
    return id;
  }

  modelFromHeaders(
    headers: Record<string, unknown> | undefined,
  ): string | null {
    if (!headers) return null;
    const raw = headerValue(headers['x-ai-model']);
    if (!raw) return null;
    return trimField(raw, MAX_MODEL_LEN);
  }

  clientFromHeaders(
    headers: Record<string, unknown> | undefined,
  ): string | null {
    if (!headers) return null;
    const raw = headerValue(headers['x-ai-client']);
    if (!raw) return null;
    return trimField(raw, MAX_CLIENT_LEN);
  }

  formatMcpClient(clientInfo: { name?: string; version?: string } | null): string | null {
    if (!clientInfo?.name) return null;
    const version = clientInfo.version ? ` ${clientInfo.version}` : '';
    return trimField(`${clientInfo.name}${version}`.trim(), MAX_CLIENT_LEN);
  }
}

function headerValue(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value) && typeof value[0] === 'string') {
    return value[0].trim();
  }
  return '';
}

function trimField(value: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return trimmed.slice(0, max);
}