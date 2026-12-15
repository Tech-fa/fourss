import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { RiskFactorScale } from './risk-factor-scale.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('risk_factors')
@TrackChanges()
export class RiskFactor {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;

  @OneToMany(() => RiskFactorScale, (scale) => scale.factor)
  scales: RiskFactorScale[];
}
