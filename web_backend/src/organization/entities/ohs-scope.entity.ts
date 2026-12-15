import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from 'typeorm';
import { Document } from '../../document/document.entity';
import { User } from '../../user/user.entity';
import { TrackChanges } from '../../history/track-changes.decorator';
import { ExcludeField } from '../../history/track-changes.decorator';
import { OhsScopeSite } from './ohs-scope-site.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export type ScopeExclusion = { description: string; justification: string };

@Entity('ohs_scopes')
@TrackChanges()
export class OhsScope {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'text' })
  statement: string;

  @Column({ type: 'text' })
  activities: string;

  @Column({ type: 'text', nullable: true })
  boundaries: string | null;

  @Column({ type: 'json', nullable: true })
  exclusions: ScopeExclusion[] | null;

  @ManyToOne(() => Document, { nullable: true })
  @JoinColumn({ name: 'document_id' })
  document: Document | null;

  @Column({ name: 'document_id', type: 'varchar', length: 255, nullable: true })
  documentId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy: User | null;

  @Column({ name: 'updated_by', type: 'varchar', length: 255, nullable: true })
  updatedById: string | null;

  @OneToMany(() => OhsScopeSite, (row) => row.scope)
  @ExcludeField()
  scopeSites: OhsScopeSite[];

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;
}