import { Column, Entity, PrimaryColumn } from 'typeorm';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

export enum AiCitationSourceType {
  DOCUMENT = 'document',
  RECORD = 'record',
}

@Entity('ai_citations')
export class AiCitation {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'owner_type', type: 'varchar', length: 64 })
  ownerType: string;

  @Column({ name: 'owner_id', type: 'varchar', length: 36 })
  ownerId: string;

  @Column({
    name: 'source_type',
    type: 'enum',
    enum: AiCitationSourceType,
  })
  sourceType: AiCitationSourceType;

  @Column({ name: 'document_id', type: 'varchar', length: 255, nullable: true })
  documentId: string | null;

  @Column({
    name: 'document_version_id',
    type: 'int',
    nullable: true,
  })
  documentVersionId: number | null;

  @Column({ name: 'record_type', type: 'varchar', length: 64, nullable: true })
  recordType: string | null;

  @Column({ name: 'record_id', type: 'varchar', length: 64, nullable: true })
  recordId: string | null;

  @Column({ name: 'file_id', type: 'varchar', length: 255, nullable: true })
  fileId: string | null;

  @Column({ type: 'int', nullable: true })
  page: number | null;

  @Column({ type: 'text', nullable: true })
  passage: string | null;

  @Column({ type: 'tinyint', default: 0 })
  verified: boolean;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ name: 'updated_at', type: 'bigint', transformer: epochMillisTransformer })
  updatedAt: number;

  @Column({ type: 'tinyint', default: 0 })
  deleted: boolean;
}