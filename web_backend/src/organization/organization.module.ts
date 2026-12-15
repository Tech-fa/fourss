import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../document/document.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { EvidenceMappingRule } from '../evidence/entities/evidence-mapping-rule.entity';
import { PermissionModule } from '../permissions/permission.module';
import { Site } from '../sites/entities/site.entity';
import { SitesModule } from '../sites/sites.module';
import { StandardsModule } from '../standards/standards.module';
import { TeamModule } from '../teams/team.module';
import { ContextIssue } from './entities/context-issue.entity';
import { InterestedParty } from './entities/interested-party.entity';
import { OhsScope } from './entities/ohs-scope.entity';
import { OhsScopeSite } from './entities/ohs-scope-site.entity';
import { OrganizationProfile } from './entities/organization-profile.entity';
import { ContextController } from './context.controller';
import { ContextExportService } from './context-export.service';
import { ContextService } from './context.service';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { ScopeController } from './scope.controller';
import { ScopeService } from './scope.service';
import { OhsScopeEvidenceRegistration } from './registrations/ohs-scope.evidence-registration';
import { ContextIssueEvidenceRegistration } from './registrations/context-issue.evidence-registration';
import { InterestedPartyEvidenceRegistration } from './registrations/interested-party.evidence-registration';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrganizationProfile,
      OhsScope,
      OhsScopeSite,
      ContextIssue,
      InterestedParty,
      Document,
      DocumentVersion,
      Site,
      EvidenceMappingRule,
    ]),
    SitesModule,
    StandardsModule,
    PermissionModule,
    TeamModule,
  ],
  controllers: [ProfileController, ScopeController, ContextController],
  providers: [
    ProfileService,
    ScopeService,
    ContextService,
    ContextExportService,
    OhsScopeEvidenceRegistration,
    ContextIssueEvidenceRegistration,
    InterestedPartyEvidenceRegistration,
  ],
  exports: [ContextService],
})
export class OrganizationModule {}