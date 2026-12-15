import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { AiFeatureKey } from '../ai-features';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AiCallLogOutcome {
  SUCCESS = 'success',
  REFUSED = 'refused',
  ERROR = 'error',
}

@Entity('ai_call_logs')
export class AiCallLog {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 64 })
  feature: AiFeatureKey;

  @Column({ name: 'user_id', type: 'varchar', length: 255, nullable: true })
  @Index('IDX_ai_call_logs_user_called', ['userId', 'calledAt'])
  userId: string | null;

  @Column({ type: 'varchar', length: 128 })
  model: string;

  @Column({ type: 'varchar', length: 128, nullable: true })
  client: string | null;

  @Column({ name: 'http_method', type: 'varchar', length: 8 })
  httpMethod: string;

  @Column({ type: 'varchar', length: 255 })
  route: string;

  @Column({ name: 'record_type', type: 'varchar', length: 64, nullable: true })
  recordType: string | null;

  @Column({ name: 'record_id', type: 'varchar', length: 64, nullable: true })
  recordId: string | null;

  @Column({
    type: 'enum',
    enum: AiCallLogOutcome,
  })
  outcome: AiCallLogOutcome;

  @Column({ name: 'status_code', type: 'int' })
  statusCode: number;

  @Column({ name: 'duration_ms', type: 'int' })
  durationMs: number;

  @Column({ name: 'called_at', type: 'bigint', transformer: epochMillisTransformer })
  @Index('IDX_ai_call_logs_called_at')
  @Index('IDX_ai_call_logs_feature_called', ['feature', 'calledAt'])
  calledAt: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}