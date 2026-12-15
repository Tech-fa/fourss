import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Minimal site record for reminder escalation (owner lookup). */
@Entity('sites')
export class Site {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ name: 'owner_user_id', type: 'varchar', length: 255, nullable: true })
  ownerUserId: string | null;

  @Column({ type: 'boolean', default: false })
  deleted: boolean;
}