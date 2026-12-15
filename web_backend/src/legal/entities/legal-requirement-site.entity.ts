import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Site } from '../../sites/entities/site.entity';
import { SiteArea } from '../../sites/entities/site-area.entity';
import { LegalRequirement } from './legal-requirement.entity';

@Entity('legal_requirement_sites')
export class LegalRequirementSite {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => LegalRequirement, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'legal_requirement_id' })
  legalRequirement: LegalRequirement;

  @Column({ name: 'legal_requirement_id', type: 'varchar', length: 36 })
  legalRequirementId: string;

  @ManyToOne(() => Site, { nullable: false })
  @JoinColumn({ name: 'site_id' })
  site: Site;

  @Column({ name: 'site_id', type: 'varchar', length: 36 })
  siteId: string;

  @ManyToOne(() => SiteArea, { nullable: true })
  @JoinColumn({ name: 'site_area_id' })
  siteArea: SiteArea | null;

  @Column({ name: 'site_area_id', type: 'varchar', length: 36, nullable: true })
  siteAreaId: string | null;
}