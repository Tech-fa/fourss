import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module';
import { File } from '../common/file.entity';
import { CrosswalkModule } from '../crosswalk/crosswalk.module';
import { ClauseEvidenceLink } from '../evidence/entities/clause-evidence-link.entity';
import { PermissionModule } from '../permissions/permission.module';
import { SitesModule } from '../sites/sites.module';
import { ClauseApplicability } from '../standards/entities/clause-applicability.entity';
import { Clause } from '../standards/entities/clause.entity';
import { ClauseDocumentedInformation } from '../standards/entities/clause-documented-information.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { StandardsModule } from '../standards/standards.module';
import { TeamModule } from '../teams/team.module';
import { User } from '../user/user.entity';
import { GapAssessmentEvidenceRegistration } from './gap-assessment.evidence-registration';
import { GapClauseReferenceProviders } from './gap-clause-references';
import { GapController } from './gap.controller';
import { GapTemplateController } from './gap-template.controller';
import { GapService } from './gap.service';
import { GapTemplateService } from './gap-template.service';
import { GapAssessment } from './entities/gap-assessment.entity';
import { GapItem } from './entities/gap-item.entity';
import { GapItemEvidence } from './entities/gap-item-evidence.entity';
import { GapItemInterviewee } from './entities/gap-item-interviewee.entity';
import { GapQuestion } from './entities/gap-question.entity';
import { GapScale } from './entities/gap-scale.entity';
import { GapScaleLevel } from './entities/gap-scale-level.entity';
import { GapTemplate } from './entities/gap-template.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      GapScale,
      GapScaleLevel,
      GapTemplate,
      GapQuestion,
      GapAssessment,
      GapItem,
      GapItemEvidence,
      GapItemInterviewee,
      ClauseApplicability,
      ClauseEvidenceLink,
      Clause,
      ClauseDocumentedInformation,
      StandardVersion,
      User,
      File,
    ]),
    CommonModule,
    PermissionModule,
    TeamModule,
    SitesModule,
    StandardsModule,
    CrosswalkModule,
  ],
  // GapTemplateController registers fixed paths (scales, templates); register it before GapController's GET :id.
  controllers: [GapTemplateController, GapController],
  providers: [
    GapService,
    GapTemplateService,
    GapAssessmentEvidenceRegistration,
    GapClauseReferenceProviders,
  ],
  exports: [GapService, GapTemplateService],
})
export class GapModule {}