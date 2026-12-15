import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../user/user.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('audit_settings')
export class AuditSettings {
  @PrimaryColumn({ type: 'int' })
  id: number;

  @Column({ name: 'lead_requires_competence', type: 'boolean', default: true })
  leadRequiresCompetence: boolean;

  @Column({ name: 'updated_by', type: 'varchar', length: 255, nullable: true })
  updatedById: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy: User | null;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}