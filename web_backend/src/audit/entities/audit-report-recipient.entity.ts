import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AuditReport } from './audit-report.entity';
import { User } from '../../user/user.entity';

@Entity('audit_report_recipients')
export class AuditReportRecipient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => AuditReport, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'audit_report_id' })
  auditReport: AuditReport;

  @Column({ name: 'audit_report_id', type: 'varchar', length: 36 })
  auditReportId: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Column({ name: 'user_id', type: 'varchar', length: 255, nullable: true })
  userId: string | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 320, nullable: true })
  email: string | null;

  @Column({ name: 'is_jhsc', type: 'boolean', default: false })
  isJhsc: boolean;
}