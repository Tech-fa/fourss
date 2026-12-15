import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { File } from '../../common/file.entity';
import { WorkerConcern } from './worker-concern.entity';

@Entity('worker_concern_files')
export class WorkerConcernFile {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => WorkerConcern, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'worker_concern_id' })
  workerConcern: WorkerConcern;

  @Column({ name: 'worker_concern_id', type: 'varchar', length: 36 })
  workerConcernId: string;

  @ManyToOne(() => File, { nullable: false })
  @JoinColumn({ name: 'file_id' })
  file: File;

  @Column({ name: 'file_id', type: 'varchar', length: 36 })
  fileId: string;
}