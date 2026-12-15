import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { File } from '../../common/file.entity';
import { User } from '../../user/user.entity';
import { GapItem } from './gap-item.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('gap_item_evidence')
export class GapItemEvidence {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => GapItem, (item) => item.evidence, { nullable: false })
  @JoinColumn({ name: 'gap_item_id' })
  item?: GapItem;

  @Column({ name: 'gap_item_id', type: 'varchar', length: 36 })
  gapItemId: string;

  @Column({ name: 'record_type', type: 'varchar', length: 64, nullable: true })
  recordType: string | null;

  @Column({ name: 'record_id', type: 'varchar', length: 36, nullable: true })
  recordId: string | null;

  @Column({
    name: 'record_version_id',
    type: 'varchar',
    length: 36,
    nullable: true,
  })
  recordVersionId: string | null;

  @ManyToOne(() => File, { nullable: true })
  @JoinColumn({ name: 'file_id' })
  file?: File | null;

  @Column({ name: 'file_id', type: 'varchar', length: 36, nullable: true })
  fileId: string | null;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by' })
  createdBy?: User;

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdById: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}