import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

@Entity()
export class Otp {
  @PrimaryGeneratedColumn()
  id: string;

  @Column({ name: 'email', unique: true, default: null })
  email: string;

  @Column({ unique: true })
  code: string;

  @Column({ type: 'bigint', transformer: epochMillisTransformer })
  created: number;
}
