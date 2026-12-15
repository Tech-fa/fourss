import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { ExcludeField } from '../../history/track-changes.decorator';
import { RiskRangeScale } from './risk-range-scale.entity';
import { RiskSettingFactorScale } from './risk-setting-factor-scale.entity';
import { RiskSettingTeam } from './risk-setting-team.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum ReviewPeriod {
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
}

@Entity('risk_settings')
@TrackChanges()
export class RiskSetting {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @OneToMany(() => RiskRangeScale, (range) => range.setting, { cascade: true })
  @ExcludeField()
  riskRanges: RiskRangeScale[];

  @OneToMany(
    () => RiskSettingFactorScale,
    (row) => row.riskSetting,
    { cascade: true },
  )
  @ExcludeField()
  riskFactorScales: RiskSettingFactorScale[];

  @Column({ type: 'enum', enum: ReviewPeriod, default: ReviewPeriod.MONTHLY })
  review: ReviewPeriod;

  @Column({ name: 'operation_threshold', type: 'decimal', precision: 12, scale: 2, default: 0 })
  operationThreshold: number;

  @OneToMany(() => RiskSettingTeam, (row) => row.riskSetting, { cascade: true })
  @ExcludeField()
  teams: RiskSettingTeam[];

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}
