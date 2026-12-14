import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { RiskFactorScale } from './risk-factor-scale.entity';

@Entity('risk_factors')
@TrackChanges()
export class RiskFactor {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => RiskFactorScale, (scale) => scale.factor)
  scales: RiskFactorScale[];
}
