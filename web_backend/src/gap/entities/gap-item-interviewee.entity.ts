import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { JobRole } from '../../job-roles/entities/job-role.entity';
import { GapItem } from './gap-item.entity';

@Entity('gap_item_interviewees')
export class GapItemInterviewee {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => GapItem, (item) => item.interviewees, { nullable: false })
  @JoinColumn({ name: 'gap_item_id' })
  item?: GapItem;

  @Column({ name: 'gap_item_id', type: 'varchar', length: 36 })
  gapItemId: string;

  @ManyToOne(() => JobRole, { nullable: true })
  @JoinColumn({ name: 'job_role_id' })
  jobRole?: JobRole | null;

  @Column({ name: 'job_role_id', type: 'varchar', length: 36, nullable: true })
  jobRoleId: string | null;

  @Column({ name: 'role_text', type: 'varchar', length: 255, nullable: true })
  roleText: string | null;

  @Column({ type: 'int', default: 1 })
  count: number;

  @Column({ type: 'text', nullable: true })
  note: string | null;
}