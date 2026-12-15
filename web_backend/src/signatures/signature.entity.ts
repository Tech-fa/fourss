import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../user/user.entity';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

export enum SignatureMethod {
  CLICK = 'click',
  TYPED = 'typed',
  DRAWN = 'drawn',
}

export enum SignatureMeaning {
  APPROVED = 'approved',
  REVIEWED = 'reviewed',
  ACKNOWLEDGED = 'acknowledged',
  ATTENDED = 'attended',
  COMPLETED = 'completed',
  VERIFIED = 'verified',
  WITNESSED = 'witnessed',
  REPORTED = 'reported',
}

@Entity('signatures')
export class Signature {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'record_type', type: 'varchar', length: 64 })
  recordType: string;

  @Column({ name: 'record_id', type: 'varchar', length: 64 })
  recordId: string;

  @Column({ name: 'record_version', type: 'varchar', length: 64 })
  recordVersion: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'signer_id' })
  signer: User;

  @Column({ name: 'signer_id', type: 'varchar', length: 255 })
  signerId: string;

  @Column({ name: 'signer_name', type: 'varchar', length: 255 })
  signerName: string;

  @Column({ name: 'signed_at', type: 'bigint', transformer: epochMillisTransformer })
  signedAt: number;

  @Column({ type: 'varchar', length: 32 })
  meaning: SignatureMeaning;

  @Column({
    type: 'enum',
    enum: SignatureMethod,
  })
  method: SignatureMethod;

  @Column({ name: 'typed_name', type: 'varchar', length: 255, nullable: true })
  typedName: string | null;

  @Column({ name: 'image_data', type: 'mediumtext', nullable: true })
  imageData: string | null;

  @Column({ name: 'content_hash', type: 'char', length: 64, nullable: true })
  contentHash: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 512, nullable: true })
  userAgent: string | null;

  @Column({ name: 'created_at', type: 'bigint', transformer: epochMillisTransformer })
  createdAt: number;
}