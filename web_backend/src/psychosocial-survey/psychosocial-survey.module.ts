import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationModule } from '../notification/notification.module';
import { PermissionModule } from '../permissions/permission.module';
import { QueueModule } from '../queue/queue.module';
import { User } from '../user/user.entity';
import { TeamMember } from '../teams/team-member.entity';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { PsychosocialSurveyController } from './psychosocial-survey.controller';
import { PsychosocialSurveyService } from './psychosocial-survey.service';
import { PsychosocialSurveyCronService } from './psychosocial-survey.cron';
import { PsychosocialSurveyEmailHandler } from './psychosocial-survey.email-handler';
import { PsySurveyTemplate } from './entities/psy-survey-template.entity';
import { PsyDimension } from './entities/psy-dimension.entity';
import { PsyQuestion } from './entities/psy-question.entity';
import { PsySurvey } from './entities/psy-survey.entity';
import { PsySurveyAudience } from './entities/psy-survey-audience.entity';
import { PsySurveyInvitation } from './entities/psy-survey-invitation.entity';
import { PsySurveyResponse } from './entities/psy-survey-response.entity';
import { PsySurveyAnswer } from './entities/psy-survey-answer.entity';
import { PsySurveySignal } from './entities/psy-survey-signal.entity';
import { RiskAssessmentSurveySignal } from './entities/risk-assessment-survey-signal.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PsySurveyTemplate,
      PsyDimension,
      PsyQuestion,
      PsySurvey,
      PsySurveyAudience,
      PsySurveyInvitation,
      PsySurveyResponse,
      PsySurveyAnswer,
      PsySurveySignal,
      RiskAssessmentSurveySignal,
      TeamMember,
      User,
      RiskAssessment,
    ]),
    PermissionModule,
    QueueModule,
    NotificationModule,
  ],
  controllers: [PsychosocialSurveyController],
  providers: [
    PsychosocialSurveyService,
    PsychosocialSurveyCronService,
    PsychosocialSurveyEmailHandler,
  ],
  exports: [PsychosocialSurveyService],
})
export class PsychosocialSurveyModule {}