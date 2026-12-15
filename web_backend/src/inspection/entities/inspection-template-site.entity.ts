import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Site } from '../../sites/entities/site.entity';
import { SiteArea } from '../../sites/entities/site-area.entity';
import { InspectionTemplate } from './inspection-template.entity';

@Entity('inspection_template_sites')
export class InspectionTemplateSite {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ManyToOne(() => InspectionTemplate, (t) => t.siteLinks, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'template_id' })
  template?: InspectionTemplate;

  @Column({ name: 'template_id', type: 'varchar', length: 36 })
  templateId: string;

  @ManyToOne(() => Site, { nullable: false })
  @JoinColumn({ name: 'site_id' })
  site?: Site;

  @Column({ name: 'site_id', type: 'varchar', length: 36 })
  siteId: string;

  @ManyToOne(() => SiteArea, { nullable: true })
  @JoinColumn({ name: 'site_area_id' })
  siteArea?: SiteArea | null;

  @Column({ name: 'site_area_id', type: 'varchar', length: 36, nullable: true })
  siteAreaId: string | null;
}