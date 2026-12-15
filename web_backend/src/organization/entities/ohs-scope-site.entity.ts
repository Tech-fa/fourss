import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Site } from '../../sites/entities/site.entity';
import { OhsScope } from './ohs-scope.entity';

@Entity('ohs_scope_sites')
export class OhsScopeSite {
  @PrimaryColumn({ name: 'scope_id', type: 'varchar', length: 36 })
  scopeId: string;

  @PrimaryColumn({ name: 'site_id', type: 'varchar', length: 36 })
  siteId: string;

  @ManyToOne(() => OhsScope, (scope) => scope.scopeSites, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'scope_id' })
  scope: OhsScope;

  @ManyToOne(() => Site)
  @JoinColumn({ name: 'site_id' })
  site: Site;
}