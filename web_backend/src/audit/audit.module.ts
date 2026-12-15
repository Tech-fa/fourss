import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditRole } from './entities/audit-role.entity';
import { AuditDocumentType } from './entities/document-type.entity';
import { AuditActivityType } from './entities/audit-activity-type.entity';
import { AuditService } from './audit.service';
import { AuditController } from './audit.controller';
import { UsersModule } from '../user/user.module';
import { User } from '../user/user.entity';
import { TeamModule } from '../teams/team.module';
import { CommonModule } from '../common/common.module';
import { PermissionModule } from '../permissions/permission.module';
import { AuditPersonnel } from './entities/audit-personnel.entity';
import { AuditProgram } from './entities/audit-program.entity';
import { ChecklistDefinition } from './entities/checklist-definition.entity';
import { ChecklistDefinitionVersion } from './entities/checklist-definition-version.entity';
import { ChecklistSectionDefinition } from './entities/checklist-section-definition.entity';
import { ChecklistQuestionDefinition } from './entities/checklist-question-definition.entity';
import { AuditInstance } from './entities/audit-instance.entity';
import { AuditInstanceAttachment } from './entities/audit-instance-attachment.entity';
import { File } from '../common/file.entity';
import { AuditInstanceChecklistVersion } from './entities/audit-instance-checklist-versions.entity';
import { AuditTeamMember } from './entities/audit-team-member.entity';
import { AuditReport } from './entities/audit-report.entity';
import { AuditChecklistResponse } from './entities/audit-checklist-response.entity';
import { AuditFinding } from './entities/audit-finding.entity';
import { AuditFindingEvidence } from './entities/audit-finding-evidence.entity';
import { DocumentModule } from '../document/document.module';
import { ChecklistDefinitionTeam } from './entities/checklist-definition-team.entity';
import { QueueModule } from '../queue/queue.module';
import { AuditProgramScheduleEntry } from './entities/audit-program-schedule-entry.entity';
import { AuditProgramStandard } from './entities/audit-program-standard.entity';
import { Standard } from './entities/standard.entity';
import { StandardImplementation } from '../standards/standard-implementation.entity';
import { AuditProgrammeConsultationRegistration } from './consultation-audit-programme.registration';
import { StandardsModule } from '../standards/standards.module';
import { ChecklistQuestionClause } from './entities/checklist-question-clause.entity';
import { AuditFindingGrade } from './entities/audit-finding-grade.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardVersion } from '../standards/entities/standard-version.entity';
import { ChecklistReferenceConverter } from './checklist-reference';
import { AuditFindingGradeService } from './audit-finding-grade.service';
import { AuditChecklistClausesService } from './audit-checklist-clauses.service';
import { AuditInstanceAuditeeTeam } from './entities/audit-instance-auditee-team.entity';
import { AuditInstanceAuditee } from './entities/audit-instance-auditee.entity';
import { AuditInstanceWorkerRep } from './entities/audit-instance-worker-rep.entity';
import { AuditReportRecipient } from './entities/audit-report-recipient.entity';
import { ExportModule } from '../export/export.module';
import { AuditorCompetenceRecord } from './entities/auditor-competence-record.entity';
import { AuditSettings } from './entities/audit-settings.entity';
import { TeamMember } from '../teams/team-member.entity';
import { AuditCompetenceService } from './audit-competence.service';
import { SitesModule } from '../sites/sites.module';
import { Site } from '../sites/entities/site.entity';
import { AuditCoverageService } from './audit-coverage.service';
import { AuditScheduleEntryClause } from './entities/audit-schedule-entry-clause.entity';
import { AuditFrequencyDecision } from './entities/audit-frequency-decision.entity';
import { AuditPlanningSignalRegistry } from './planning/audit-planning-signal-registry';
import { AuditRiskPlanningSignal } from './planning/risk.signal';
import { AuditFindingsPlanningSignal } from './planning/findings.signal';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { Risk } from '../risk/entities/risk.entity';
import { RiskRangeScale } from '../risk/entities/risk-range-scale.entity';
@Module({
  imports: [
    SitesModule,
    TypeOrmModule.forFeature([
      AuditRole,
      AuditPersonnel,
      User,
      AuditDocumentType,
      AuditActivityType,
      AuditProgram,
      AuditInstance,
      AuditInstanceAttachment,
      File,
      AuditInstanceChecklistVersion,
      AuditTeamMember,
      AuditReport,
      ChecklistDefinition,
      ChecklistDefinitionVersion,
      ChecklistSectionDefinition,
      ChecklistQuestionDefinition,
      AuditChecklistResponse,
      AuditFinding,
      AuditFindingEvidence,
      ChecklistDefinitionTeam,
      AuditProgramScheduleEntry,
      AuditProgramStandard,
      Standard,
      StandardImplementation,
      ChecklistQuestionClause,
      AuditFindingGrade,
      Clause,
      StandardVersion,
      AuditInstanceAuditeeTeam,
      AuditInstanceAuditee,
      AuditInstanceWorkerRep,
      AuditReportRecipient,
      AuditorCompetenceRecord,
      AuditSettings,
      TeamMember,
      AuditScheduleEntryClause,
      AuditFrequencyDecision,
      Site,
      RiskAssessment,
      Risk,
      RiskRangeScale,
    ]),
    ExportModule,
    UsersModule,
    TeamModule,
    CommonModule,
    PermissionModule,
    DocumentModule,
    QueueModule,
    StandardsModule,
  ],
  controllers: [AuditController],
  providers: [
    AuditService,
    ChecklistReferenceConverter,
    AuditFindingGradeService,
    AuditChecklistClausesService,
    AuditCompetenceService,
    AuditCoverageService,
    {
      provide: AuditPlanningSignalRegistry,
      useFactory: () => new AuditPlanningSignalRegistry(),
    },
    AuditRiskPlanningSignal,
    AuditFindingsPlanningSignal,
    AuditProgrammeConsultationRegistration,
  ],
  exports: [
    AuditService,
    AuditCompetenceService,
    AuditCoverageService,
    AuditPlanningSignalRegistry,
  ],
})
export class AuditModule {}