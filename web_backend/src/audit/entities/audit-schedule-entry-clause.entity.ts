import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Clause } from '../../standards/entities/clause.entity';
import { AuditProgramScheduleEntry } from './audit-program-schedule-entry.entity';
import { epochMillisTransformer } from '../../util/epoch-millis.transformer';

@Entity('audit_schedule_entry_clauses')
@Unique(['scheduleEntryId', 'clauseId'])
export class AuditScheduleEntryClause {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => AuditProgramScheduleEntry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'schedule_entry_id' })
  scheduleEntry: AuditProgramScheduleEntry;

  @Column({ name: 'schedule_entry_id', type: 'varchar', length: 36 })
  scheduleEntryId: string;

  @ManyToOne(() => Clause, { nullable: false })
  @JoinColumn({ name: 'clause_id' })
  clause: Clause;

  @Column({ name: 'clause_id', type: 'varchar', length: 36 })
  clauseId: string;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}