import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../user/user.entity';
import type { ImportRowResult } from './import-kind.registry';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

export type ImportBatchStatus =
  | 'preview'
  | 'committed'
  | 'discarded'
  | 'expired';

export type ImportBatchSummary = {
  created: number;
  updated: number;
  unchanged: number;
};

@Entity('import_batches')
export class ImportBatch {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 64 })
  kind: string;

  @Column({
    type: 'enum',
    enum: ['preview', 'committed', 'discarded', 'expired'],
  })
  status: ImportBatchStatus;

  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName: string;

  @Column({ name: 'row_count', type: 'int' })
  rowCount: number;

  @Column({ name: 'error_count', type: 'int' })
  errorCount: number;

  @Column({ type: 'json' })
  rows: ImportRowResult[];

  @Column({ type: 'json', nullable: true })
  summary: ImportBatchSummary | null;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  createdBy?: User;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'committed_at', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  committedAt: number | null;

  @Column({ name: 'expires_at', type: 'bigint', transformer: epochMillisTransformer })
  expiresAt: number;
}