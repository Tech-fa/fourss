import { BadRequestException } from "@nestjs/common";
import { AuditFindingGradeCategory } from "./entities/audit-finding-grade.entity";
import { AuditFindingClassification } from "./entities/audit-finding.entity";
import { auditHttpError } from "./audit.errors";

export type FindingGradeLike = {
  category: AuditFindingGradeCategory;
};

export type FindingCitationInput = {
  description?: string | null;
  clauseId?: string | null;
  legalReference?: string | null;
  objectiveEvidence?: string | null;
  evidenceCount?: number;
};

export function classificationForGradeCategory(
  category: AuditFindingGradeCategory,
): AuditFindingClassification {
  switch (category) {
    case AuditFindingGradeCategory.OBSERVATION:
      return AuditFindingClassification.OBSERVATION;
    case AuditFindingGradeCategory.OPPORTUNITY_FOR_IMPROVEMENT:
      return AuditFindingClassification.OPPORTUNITY;
    case AuditFindingGradeCategory.POSITIVE_PRACTICE:
      return AuditFindingClassification.POSITIVE_PRACTICE;
    default:
      return AuditFindingClassification.NON_CONFORMITY;
  }
}

export function assertNonConformityFindingRules(
  grade: FindingGradeLike,
  input: FindingCitationInput,
): void {
  if (grade.category !== AuditFindingGradeCategory.NON_CONFORMITY) return;
  const hasCitation =
    !!input.clauseId?.trim() || !!input.legalReference?.trim();
  if (!hasCitation) {
    throw new BadRequestException(auditHttpError("AUDIT_086"));
  }
  if (!input.description?.trim()) {
    throw new BadRequestException(auditHttpError("AUDIT_087"));
  }
  const hasEvidence =
    !!input.objectiveEvidence?.trim() || (input.evidenceCount ?? 0) > 0;
  if (!hasEvidence) {
    throw new BadRequestException(auditHttpError("AUDIT_088"));
  }
}

export function assertCanRaiseNc(grade: FindingGradeLike): void {
  if (grade.category !== AuditFindingGradeCategory.NON_CONFORMITY) {
    throw new BadRequestException(auditHttpError("AUDIT_092"));
  }
}