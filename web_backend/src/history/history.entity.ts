import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../user/user.entity';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

@Entity('histories')
@Index(['entityId', 'entityType'])
export class History {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'entity_type' })
  entityType: string;

  @Column({ name: 'entity_id' })
  entityId: string;

  @Column({ name: 'changes', type: 'json' })
  changes: {[key: string]: {oldValue: any, newValue: any}};

  @Column({ name: 'action' })
  action: string; // CREATE, UPDATE, DELETE

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
