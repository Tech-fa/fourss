import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditInstance } from '../audit/entities/audit-instance.entity';
import { ImmediateAction } from '../common/immediate-action.entity';
import { Document } from '../document/document.entity';
import { Site } from '../sites/entities/site.entity';
import { NCCorrectiveAction } from '../non-conformities/entities/nc-corrective-action.entity';
import { NonConformity } from '../non-conformities/entities/non-conformity.entity';
import { CommonModule } from '../common/common.module';
import { NotificationModule } from '../notification/notification.module';
import { QueueModule } from '../queue/queue.module';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { User } from '../user/user.entity';
import { UsersModule } from '../user/user.module';
import { EscalationService } from './escalation.service';
import { ReminderController } from './reminder.controller';
import { ReminderCronService } from './reminder.cron';
import { ReminderDelivery } from './reminder-delivery.entity';
import { ReminderEscalation } from './reminder-escalation.entity';
import { ReminderRule } from './reminder-rule.entity';
import { ReminderSend } from './reminder-send.entity';
import { REMINDER_SOURCES, ReminderService } from './reminder.service';
import { AuditInstanceReminderSource } from './sources/audit-instance.source';
import { CorrectiveActionReminderSource } from './sources/corrective-action.source';
import { DocumentReminderSource } from './sources/document.source';
import { ImmediateActionReminderSource } from './sources/immediate-action.source';
import { NonConformityReminderSource } from './sources/non-conformity.source';
import { RiskAssessmentReminderSource } from './sources/risk-assessment.source';
import { ContextIssueReminderSource } from './sources/context-issue.source';
import { InterestedPartyReminderSource } from './sources/interested-party.source';
import { ContextIssue } from '../organization/entities/context-issue.entity';
import { InterestedParty } from '../organization/entities/interested-party.entity';
import { Contractor } from '../contractors/entities/contractor.entity';
import { ContractorCertificateReminderSource } from './sources/contractor-certificate.source';
import { AuditorCertificateReminderSource } from './sources/auditor-certificate.source';
import { AuditorCompetenceRecord } from '../audit/entities/auditor-competence-record.entity';
import { OhsOpportunity } from '../ohs-opportunity/entities/ohs-opportunity.entity';
import { OhsOpportunityReminderSource } from './sources/ohs-opportunity.source';
import { OhsMeeting } from '../ohs-meetings/entities/ohs-meeting.entity';
import { OhsMeetingReminderSource } from '../ohs-meetings/sources/ohs-meeting.source';
import { OhsMeeting } from '../ohs-meetings/entities/ohs-meeting.entity';
import { OhsMeetingReminderSource } from '../ohs-meetings/sources/ohs-meeting.source';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ReminderRule,
      ReminderDelivery,
      ReminderEscalation,
      ReminderSend,
      User,
      Site,
      AuditInstance,
      NonConformity,
      NCCorrectiveAction,
      ImmediateAction,
      Document,
      RiskAssessment,
      ContextIssue,
      InterestedParty,
      Contractor,
      AuditorCompetenceRecord,
      OhsOpportunity,
      OhsMeeting,
    ]),
    QueueModule,
    CommonModule,
    NotificationModule,
    UsersModule,
  ],
  controllers: [ReminderController],
  providers: [
    AuditInstanceReminderSource,
    NonConformityReminderSource,
    CorrectiveActionReminderSource,
    ImmediateActionReminderSource,
    DocumentReminderSource,
    RiskAssessmentReminderSource,
    ContextIssueReminderSource,
    InterestedPartyReminderSource,
    ContractorCertificateReminderSource,
    AuditorCertificateReminderSource,
    OhsOpportunityReminderSource,
    OhsMeetingReminderSource,
    EscalationService,
    {
      provide: REMINDER_SOURCES,
      useFactory: (
        audits: AuditInstanceReminderSource,
        nonConformities: NonConformityReminderSource,
        correctiveActions: CorrectiveActionReminderSource,
        immediateActions: ImmediateActionReminderSource,
        documents: DocumentReminderSource,
        riskAssessments: RiskAssessmentReminderSource,
        contextIssues: ContextIssueReminderSource,
        interestedParties: InterestedPartyReminderSource,
        contractorCertificates: ContractorCertificateReminderSource,
        auditorCertificates: AuditorCertificateReminderSource,
        ohsOpportunities: OhsOpportunityReminderSource,
        ohsMeetings: OhsMeetingReminderSource,
      ) => [
        audits,
        nonConformities,
        correctiveActions,
        immediateActions,
        documents,
        riskAssessments,
        contextIssues,
        interestedParties,
        contractorCertificates,
        auditorCertificates,
        ohsOpportunities,
        ohsMeetings,
      ],
      inject: [
        AuditInstanceReminderSource,
        NonConformityReminderSource,
        CorrectiveActionReminderSource,
        ImmediateActionReminderSource,
        DocumentReminderSource,
        RiskAssessmentReminderSource,
        ContextIssueReminderSource,
        InterestedPartyReminderSource,
        ContractorCertificateReminderSource,
        AuditorCertificateReminderSource,
        OhsOpportunityReminderSource,
        OhsMeetingReminderSource,
      ],
    },
    ReminderService,
    ReminderCronService,
  ],
})
export class RemindersModule {}