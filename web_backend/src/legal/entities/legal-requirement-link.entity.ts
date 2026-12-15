import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../user/user.entity';
import { LegalRequirement } from './legal-requirement.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('legal_requirement_links')
export class LegalRequirementLink {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => LegalRequirement, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'legal_requirement_id' })
  legalRequirement: LegalRequirement;

  @Column({ name: 'legal_requirement_id', type: 'varchar', length: 36 })
  legalRequirementId: string;

  @Column({ name: 'record_type', type: 'varchar', length: 50 })
  recordType: string;

  @Column({ name: 'record_id', type: 'varchar', length: 36 })
  recordId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by_id' })
  createdBy: User | null;

  @Column({ name: 'created_by_id', type: 'varchar', length: 255, nullable: true })
  createdById: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}