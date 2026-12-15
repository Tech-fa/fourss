import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { RiskRange } from './risk-range.entity';
import { RiskSetting } from './risk-setting.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_range_scales')
export class RiskRangeScale {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => RiskSetting, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'setting_id' })
  setting: RiskSetting;

  @Column({ name: 'setting_id', type: 'varchar', length: 36 })
  settingId: string;

  @ManyToOne(() => RiskRange, { nullable: false })
  @JoinColumn({ name: 'range_id' })
  range: RiskRange;

  @Column({ name: 'range_id', type: 'varchar', length: 36 })
  rangeId: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  min: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  max: number;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}
