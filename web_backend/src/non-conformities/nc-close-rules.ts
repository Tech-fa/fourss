import { InvestigationAction } from './entities/investigation.entity';

export type NcExtentStatus =
  | 'not_assessed'
  | 'none_found'
  | 'exists_elsewhere'
  | 'could_occur_elsewhere';

export type NcCloseRuleFailure =
  | 'NON_CONFORMITY_089'
  | 'NON_CONFORMITY_090'
  | 'NON_CONFORMITY_091'
  | 'NON_CONFORMITY_092';

export type NcCloseRuleInput = {
  extentStatus: NcExtentStatus;
  riskReviewCount: number;
  hasInvestigation: boolean;
  workerParticipantCount: number;
  noWorkerParticipationReason: string | null | undefined;
  investigationAction: InvestigationAction | null | undefined;
  codedCauseCount: number;
};

export function checkNcCloseRules(
  input: NcCloseRuleInput,
): NcCloseRuleFailure | null {
  if (input.extentStatus === 'not_assessed') {
    return 'NON_CONFORMITY_089';
  }
  if (
    (input.extentStatus === 'exists_elsewhere' ||
      input.extentStatus === 'could_occur_elsewhere') &&
    input.riskReviewCount < 1
  ) {
    return 'NON_CONFORMITY_090';
  }
  if (input.hasInvestigation) {
    const hasWorkerVoice =
      input.workerParticipantCount > 0 ||
      (input.noWorkerParticipationReason?.trim()?.length ?? 0) > 0;
    if (!hasWorkerVoice) {
      return 'NON_CONFORMITY_091';
    }
  }
  if (
    input.investigationAction === InvestigationAction.OPEN_RCA &&
    input.codedCauseCount < 1
  ) {
    return 'NON_CONFORMITY_092';
  }
  return null;
}

export function extentRequiresDescription(
  extentStatus: NcExtentStatus,
): boolean {
  return (
    extentStatus === 'exists_elsewhere' ||
    extentStatus === 'could_occur_elsewhere'
  );
}

export const WORKER_PARTICIPANT_ROLES = new Set([
  'worker',
  'worker_representative',
  'jhsc_member',
]);