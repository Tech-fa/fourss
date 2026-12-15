import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { RiskFactor } from './risk-factor.entity';
import { RiskSetting } from './risk-setting.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_setting_factor_scales')
export class RiskSettingFactorScale {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => RiskSetting, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'risk_setting_id' })
  riskSetting: RiskSetting;

  @Column({ name: 'risk_setting_id', type: 'varchar', length: 36 })
  riskSettingId: string;

  @ManyToOne(() => RiskFactor, { nullable: false })
  @JoinColumn({ name: 'risk_factor_id' })
  riskFactor: RiskFactor;

  @Column({ name: 'risk_factor_id', type: 'varchar', length: 36 })
  riskFactorId: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: 1 })
  weight: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}
