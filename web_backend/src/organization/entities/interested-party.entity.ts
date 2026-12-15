import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Team } from '../../teams/team.entity';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { ContextRegisterStatus } from './context-issue.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum InterestedPartyType {
  INTERNAL = 'internal',
  EXTERNAL = 'external',
}

export enum InterestedPartyCategory {
  WORKERS = 'workers',
  WORKER_REPRESENTATIVES = 'worker_representatives',
  JHSC = 'jhsc',
  MANAGEMENT = 'management',
  CONTRACTORS = 'contractors',
  SUPPLIERS = 'suppliers',
  CUSTOMERS = 'customers',
  REGULATORS = 'regulators',
  INSURERS = 'insurers',
  UNIONS = 'unions',
  COMMUNITY = 'community',
  EMERGENCY_SERVICES = 'emergency_services',
  OTHER = 'other',
}

export enum LegalRequirementStatus {
  YES = 'yes',
  NO = 'no',
  COULD_BECOME = 'could_become',
}

@Entity('interested_parties')
@TrackChanges()
export class InterestedParty {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Team, { nullable: false })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @Column({ name: 'team_id', type: 'int' })
  teamId: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({
    name: 'party_type',
    type: 'enum',
    enum: InterestedPartyType,
  })
  partyType: InterestedPartyType;

  @Column({
    type: 'enum',
    enum: InterestedPartyCategory,
  })
  category: InterestedPartyCategory;

  @Column({ name: 'needs_expectations', type: 'text' })
  needsExpectations: string;

  @Column({
    name: 'legal_requirement',
    type: 'enum',
    enum: LegalRequirementStatus,
  })
  legalRequirement: LegalRequirementStatus;

  @Column({ name: 'how_addressed', type: 'text', nullable: true })
  howAddressed: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'owner_id', type: 'varchar', length: 255 })
  ownerId: string;

  @Column({ name: 'review_date', type: 'bigint', transformer: epochMillisTransformer })
  reviewDate: number;

  @Column({
    type: 'enum',
    enum: ContextRegisterStatus,
    default: ContextRegisterStatus.ACTIVE,
  })
  status: ContextRegisterStatus;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}