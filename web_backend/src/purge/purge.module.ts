import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module';
import { File } from '../common/file.entity';
import { Hazard } from '../hazard/entities/hazard.entity';
import { HazardRiskAssessmentLink } from '../hazard/entities/hazard-risk-assessment-link.entity';
import { ReminderRule } from '../reminders/reminder-rule.entity';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { HazardPurgeDefinition } from './definitions/hazard.purge';
import { ReminderRulePurgeDefinition } from './definitions/reminder-rule.purge';
import { RiskAssessmentPurgeDefinition } from './definitions/risk-assessment.purge';
import { PurgeLog } from './purge-log.entity';
import { PurgeController } from './purge.controller';
import { PurgeService } from './purge.service';

@Module({
  imports: [
    CommonModule,
    TypeOrmModule.forFeature([
      PurgeLog,
      File,
      Hazard,
      HazardRiskAssessmentLink,
      RiskAssessment,
      ReminderRule,
    ]),
  ],
  controllers: [PurgeController],
  providers: [
    PurgeService,
    HazardPurgeDefinition,
    RiskAssessmentPurgeDefinition,
    ReminderRulePurgeDefinition,
  ],
  exports: [PurgeService],
})
export class PurgeModule {}