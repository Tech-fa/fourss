import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditFinding } from '../audit/entities/audit-finding.entity';
import { AuditInstance } from '../audit/entities/audit-instance.entity';
import { AuditReport } from '../audit/entities/audit-report.entity';
import { File } from '../common/file.entity';
import { Document } from '../document/document.entity';
import { DocumentVersion } from '../document/document-version.entity';
import { DocumentAiSource } from '../document/document-ai-source.entity';
import { NonConformity } from '../non-conformities/entities/non-conformity.entity';
import { WorkerConcern } from '../worker-concerns/entities/worker-concern.entity';
import { PermissionModule } from '../permissions/permission.module';
import { RiskAssessment } from '../risk/entities/risk-assessment.entity';
import { Clause } from '../standards/entities/clause.entity';
import { StandardsModule } from '../standards/standards.module';
import { DocumentModule } from '../document/document.module';
import { ClauseEvidenceLink } from './entities/clause-evidence-link.entity';
import { EvidenceMappingRule } from './entities/evidence-mapping-rule.entity';
import { EvidenceController } from './evidence.controller';
import { EvidenceLinkService } from './evidence-link.service';
import { EvidenceRecordRegistry } from './evidence-record.registry';
import { EvidenceRuleSeeder } from './evidence-rule.seeder';
import { AuditFindingEvidenceRegistration } from './registrations/audit-finding.evidence-registration';
import { AuditInstanceEvidenceRegistration } from './registrations/audit-instance.evidence-registration';
import { DocumentEvidenceRegistration } from './registrations/document.evidence-registration';
import { DocumentVersionEvidenceRegistration } from './registrations/document-version.evidence-registration';
import { FileEvidenceRegistration } from './registrations/file.evidence-registration';
import { NonConformityEvidenceRegistration } from './registrations/non-conformity.evidence-registration';
import { WorkerConcernEvidenceRegistration } from './registrations/worker-concern.evidence-registration';
import { RiskAssessmentEvidenceRegistration } from './registrations/risk-assessment.evidence-registration';
import { LegalRequirement } from '../legal/entities/legal-requirement.entity';
import { LegalRequirementEvidenceRegistration } from '../legal/legal-requirement.evidence-registration';
import { AuditReportEvidenceRegistration } from './registrations/audit-report.evidence-registration';

@Global()
@Module({
  imports: [
    StandardsModule,
    DocumentModule,
    PermissionModule,
    TypeOrmModule.forFeature([
      ClauseEvidenceLink,
      EvidenceMappingRule,
      Clause,
      Document,
      DocumentVersion,
      DocumentAiSource,
      File,
      AuditInstance,
      AuditFinding,
      RiskAssessment,
      NonConformity,
      WorkerConcern,
      LegalRequirement,
      AuditReport,
    ]),
  ],
  controllers: [EvidenceController],
  providers: [
    EvidenceRecordRegistry,
    EvidenceLinkService,
    EvidenceRuleSeeder,
    DocumentEvidenceRegistration,
    DocumentVersionEvidenceRegistration,
    FileEvidenceRegistration,
    AuditInstanceEvidenceRegistration,
    AuditFindingEvidenceRegistration,
    RiskAssessmentEvidenceRegistration,
    NonConformityEvidenceRegistration,
    WorkerConcernEvidenceRegistration,
    LegalRequirementEvidenceRegistration,
    AuditReportEvidenceRegistration,
  ],
  exports: [EvidenceRecordRegistry, EvidenceLinkService],
})
export class EvidenceModule {}