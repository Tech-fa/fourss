import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LegalController } from './legal.controller';
import { LegalPackService } from './legal-pack.service';
import { LegalService } from './legal.service';
import { LegalLinkRegistry } from './legal-link.registry';
import { LegalInstrument } from './entities/legal-instrument.entity';
import { LegalRequirement } from './entities/legal-requirement.entity';
import { LegalRequirementSite } from './entities/legal-requirement-site.entity';
import { LegalRequirementJobRole } from './entities/legal-requirement-job-role.entity';
import { LegalRequirementLink } from './entities/legal-requirement-link.entity';
import { LegalTopic } from './entities/legal-topic.entity';
import { PermissionModule } from '../permissions/permission.module';
import { SitesModule } from '../sites/sites.module';
import { User } from '../user/user.entity';
import { JobRole } from '../job-roles/entities/job-role.entity';
@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      LegalInstrument,
      LegalRequirement,
      LegalRequirementSite,
      LegalRequirementJobRole,
      LegalRequirementLink,
      LegalTopic,
      User,
      JobRole,
    ]),
    PermissionModule,
    SitesModule,
  ],
  controllers: [LegalController],
  providers: [LegalLinkRegistry, LegalService, LegalPackService],
  exports: [LegalLinkRegistry, LegalService, LegalPackService],
})
export class LegalModule {}