import {
  conflictsFor,
  isValidImpartialityReason,
  type ImpartialityConflict,
} from './impartiality';
import { isCompetentLead, type CompetenceRecordLike } from './competence';

export type ImpartialityReasonDto = {
  auditPersonnelId: string;
  reason: string;
};

export type TeamMemberPlanRow = {
  auditPersonnelId: string;
  auditRoleId: string;
  userId: string | null;
  personnelTeamIds: number[];
  roleIsLead: boolean;
};

export type ImpartialityViolation = {
  auditPersonnelId: string;
  conflicts: ImpartialityConflict[];
};

export type LeadCompetenceWarning = {
  auditPersonnelId: string;
  auditRoleId: string;
};

export function resolveAuditeeScope(
  dto: { auditeeTeamIds?: number[]; auditeeUserIds?: string[] },
  existing?: { auditeeTeamIds: number[]; auditeeUserIds: string[] },
): { auditeeTeamIds: number[]; auditeeUserIds: string[] } {
  return {
    auditeeTeamIds:
      dto.auditeeTeamIds !== undefined
        ? dto.auditeeTeamIds
        : (existing?.auditeeTeamIds ?? []),
    auditeeUserIds:
      dto.auditeeUserIds !== undefined
        ? dto.auditeeUserIds
        : (existing?.auditeeUserIds ?? []),
  };
}

export function findImpartialityViolations(
  members: TeamMemberPlanRow[],
  auditeeTeamIds: number[],
  auditeeUserIds: string[],
): ImpartialityViolation[] {
  const violations: ImpartialityViolation[] = [];
  for (const member of members) {
    const conflicts = conflictsFor(member.userId, {
      auditeeTeamIds,
      auditeeUserIds,
      personnelTeamIds: member.personnelTeamIds,
    });
    if (conflicts.length > 0) {
      violations.push({
        auditPersonnelId: member.auditPersonnelId,
        conflicts,
      });
    }
  }
  return violations;
}

export function impartialityReasonMap(
  reasons: ImpartialityReasonDto[] | undefined,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of reasons ?? []) {
    map.set(row.auditPersonnelId, row.reason);
  }
  return map;
}

export function assertImpartialityReasons(
  violations: ImpartialityViolation[],
  reasons: ImpartialityReasonDto[] | undefined,
): void {
  const reasonByPersonnel = impartialityReasonMap(reasons);
  for (const violation of violations) {
    const reason = reasonByPersonnel.get(violation.auditPersonnelId);
    if (!isValidImpartialityReason(reason)) {
      throw new ImpartialityGuardError('missing_reason', violations);
    }
  }
  for (const [personnelId, reason] of reasonByPersonnel) {
    const hasViolation = violations.some(
      (v) => v.auditPersonnelId === personnelId,
    );
    if (!hasViolation) {
      throw new ImpartialityGuardError('spurious_reason', [], personnelId);
    }
    if (!isValidImpartialityReason(reason)) {
      throw new ImpartialityGuardError('invalid_reason', violations);
    }
  }
}

export class ImpartialityGuardError extends Error {
  constructor(
    readonly code: 'missing_reason' | 'spurious_reason' | 'invalid_reason',
    readonly violations: ImpartialityViolation[],
    readonly personnelId?: string,
  ) {
    super(code);
  }
}

export class LeadCompetenceGuardError extends Error {
  constructor(readonly auditPersonnelId: string) {
    super('lead_not_competent');
  }
}

export function leadCompetenceWarnings(
  members: TeamMemberPlanRow[],
  recordsByPersonnel: Map<string, CompetenceRecordLike[]>,
  referenceDate: number,
  leadRequiresCompetence: boolean,
): LeadCompetenceWarning[] {
  const warnings: LeadCompetenceWarning[] = [];
  for (const member of members) {
    if (!member.roleIsLead) continue;
    const records = recordsByPersonnel.get(member.auditPersonnelId) ?? [];
    if (!isCompetentLead(records, referenceDate)) {
      if (leadRequiresCompetence) {
        throw new LeadCompetenceGuardError(member.auditPersonnelId);
      }
      warnings.push({
        auditPersonnelId: member.auditPersonnelId,
        auditRoleId: member.auditRoleId,
      });
    }
  }
  return warnings;
}

export function impartialityPayloadForMember(
  violations: ImpartialityViolation[],
  personnelId: string,
  reasonByPersonnel: Map<string, string>,
  confirmerId: string,
  now: number,
): {
  impartialityConflicts: ImpartialityConflict[] | null;
  impartialityReason: string | null;
  impartialityConfirmedBy: string | null;
  impartialityConfirmedAt: number | null;
} {
  const violation = violations.find((v) => v.auditPersonnelId === personnelId);
  if (!violation) {
    return {
      impartialityConflicts: null,
      impartialityReason: null,
      impartialityConfirmedBy: null,
      impartialityConfirmedAt: null,
    };
  }
  const reason = reasonByPersonnel.get(personnelId)?.trim() ?? '';
  return {
    impartialityConflicts: violation.conflicts,
    impartialityReason: reason,
    impartialityConfirmedBy: confirmerId,
    impartialityConfirmedAt: now,
  };
}