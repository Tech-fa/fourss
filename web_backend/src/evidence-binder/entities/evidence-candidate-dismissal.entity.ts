import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { ClauseEvidenceLink } from '../../evidence/entities/clause-evidence-link.entity';
import { Clause } from '../../standards/entities/clause.entity';
import { User } from '../../user/user.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('evidence_candidate_dismissals')
export class EvidenceCandidateDismissal {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Clause, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clause_id' })
  clause: Clause;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;

  @ManyToOne(() => ClauseEvidenceLink, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clause_evidence_link_id' })
  link: ClauseEvidenceLink;

  @Column({ name: 'clause_evidence_link_id', type: 'varchar', length: 36 })
  clauseEvidenceLinkId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'dismissed_by' })
  dismissedBy: User;

  @Column({ name: 'dismissed_by', type: 'varchar', length: 255 })
  dismissedById: string;

  @Column({ name: 'dismissed_at', type: 'bigint', transformer: epochMillisTransformer })
  dismissedAt: number;

  @Column({ type: 'text', nullable: true })
  note: string | null;
}