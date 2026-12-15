import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { TrackChanges } from '../../history/track-changes.decorator';
import { Document } from '../../document/document.entity';
import { User } from '../../user/user.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum CorEquivalencyDocumentKind {
  ISO_CERTIFICATE = 'iso_certificate',
  CB_AUDIT_REPORT = 'cb_audit_report',
}

@Entity('cor_equivalency_documents')
@TrackChanges()
export class CorEquivalencyDocument {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({
    type: 'enum',
    enum: CorEquivalencyDocumentKind,
  })
  kind: CorEquivalencyDocumentKind;

  @ManyToOne(() => Document, { nullable: false })
  @JoinColumn({ name: 'document_id' })
  document: Document;

  @Column({ name: 'document_id', type: 'varchar', length: 36 })
  documentId: string;

  @Column({ name: 'covers_ontario', type: 'boolean', default: false })
  coversOntario: boolean;

  @Column({ name: 'issued_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  issuedOn: number | null;

  @Column({ name: 'expires_on', type: 'bigint', transformer: epochMillisTransformer, nullable: true })
  expiresOn: number | null;

  @Column({ type: 'text', nullable: true })
  note: string | null;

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