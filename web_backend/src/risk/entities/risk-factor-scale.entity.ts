import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { RiskFactor } from './risk-factor.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_factor_scales')
export class RiskFactorScale {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => RiskFactor, { nullable: false })
  @JoinColumn({ name: 'factor_id' })
  factor: RiskFactor;

  @Column({ name: 'factor_id', type: 'varchar', length: 36 })
  factorId: string;

  @Column({ type: 'int' })
  scale: number;

  @Column({ name: 'scale_name', type: 'varchar', length: 255 })
  scaleName: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}
