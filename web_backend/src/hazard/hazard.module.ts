import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HazardController } from './hazard.controller';
import { HazardService } from './hazard.service';
import { HazardType } from './entities/hazard-type.entity';
import { Hazard } from './entities/hazard.entity';
import { HazardRiskAssessmentLink } from './entities/hazard-risk-assessment-link.entity';
import { HazardRiskAssessmentLinkService } from './hazard-risk-assessment-link.service';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { Risk } from '../risk/entities/risk.entity';
import { PermissionModule } from '../permissions/permission.module';
import { TeamModule } from '../teams/team.module';
import { HazardExportService } from './hazard-export.service';
import { HazardConsultationRegistration } from './consultation-hazard.registration';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      HazardType,
      Hazard,
      HazardRiskAssessmentLink,
      RiskAssessment,
      Risk,
    ]),
    PermissionModule,
    TeamModule,
  ],
  controllers: [HazardController],
  providers: [
    HazardService,
    HazardRiskAssessmentLinkService,
    HazardExportService,
    HazardConsultationRegistration,
  ],
  exports: [HazardService, HazardRiskAssessmentLinkService],
})
export class HazardModule {}