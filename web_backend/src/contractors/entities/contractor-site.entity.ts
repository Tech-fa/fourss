import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Site } from '../../sites/entities/site.entity';
import { Contractor } from './contractor.entity';

@Entity('contractor_sites')
export class ContractorSite {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => Contractor, (contractor) => contractor.siteLinks, {
    nullable: false,
  })
  @JoinColumn({ name: 'contractor_id' })
  contractor: Contractor;

  @Column({ name: 'contractor_id', type: 'varchar', length: 36 })
  contractorId: string;

  @ManyToOne(() => Site, { nullable: false })
  @JoinColumn({ name: 'site_id' })
  site: Site;

  @Column({ name: 'site_id', type: 'varchar', length: 36 })
  siteId: string;
}