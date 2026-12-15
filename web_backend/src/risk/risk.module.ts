import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RiskController } from './risk.controller';
import { RiskService } from './risk.service';
import { RiskFactor } from './entities/risk-factor.entity';
import { RiskFactorScale } from './entities/risk-factor-scale.entity';
import { RiskRange } from './entities/risk-range.entity';
import { RiskRangeScale } from './entities/risk-range-scale.entity';
import { RiskSetting } from './entities/risk-setting.entity';
import { RiskActivity } from './entities/risk-activity.entity';
import { RiskAssessment } from './entities/risk-assessment.entity';
import { RiskActivityTeam } from './entities/risk-activity-team.entity';
import { RiskSettingFactorScale } from './entities/risk-setting-factor-scale.entity';
import { RiskSettingTeam } from './entities/risk-setting-team.entity';
import { RiskType } from './entities/risk-type.entity';
import { Risk } from './entities/risk.entity';
import { Rpn } from './entities/rpn.entity';
import { ImmediateAction } from '../common/immediate-action.entity';
import { ImmediateActionEvidence } from '../common/evidence.entity';
import { ImmediateActionComment } from '../common/immediate-action-comment.entity';
import { CommonModule } from '../common/common.module';
import { HazardModule } from '../hazard/hazard.module';
import { PermissionModule } from '../permissions/permission.module';
import { PsychosocialSurveyModule } from '../psychosocial-survey/psychosocial-survey.module';
import { SitesModule } from '../sites/sites.module';
import { OrganizationModule } from '../organization/organization.module';
import { RiskControl } from './entities/risk-control.entity';
import { RiskExposedJobRole } from './entities/risk-exposed-job-role.entity';
import { RiskAssessmentParticipant } from './entities/risk-assessment-participant.entity';
import { Hazard } from '../hazard/entities/hazard.entity';
import { JobRole } from '../job-roles/entities/job-role.entity';
import { User } from '../user/user.entity';
import { LegalModule } from '../legal/legal.module';
import { RiskAssessmentConsultationRegistration } from './consultation-risk-assessment.registration';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RiskFactor,
      RiskFactorScale,
      RiskRange,
      RiskRangeScale,
      RiskSetting,
      RiskSettingFactorScale,
      RiskSettingTeam,
      RiskActivity,
      RiskActivityTeam,
      RiskAssessment,
      RiskType,
      Risk,
      RiskControl,
      RiskExposedJobRole,
      RiskAssessmentParticipant,
      Rpn,
      Hazard,
      JobRole,
      User,
      ImmediateAction,
      ImmediateActionEvidence,
      ImmediateActionComment,
    ]),
    CommonModule,
    HazardModule,
    PermissionModule,
    PsychosocialSurveyModule,
    SitesModule,
    OrganizationModule,
    LegalModule,
  ],
  controllers: [RiskController],
  providers: [RiskService, RiskAssessmentConsultationRegistration],
  exports: [RiskService],
})
export class RiskModule {}