import { ContextIssueKind } from './endpoints'

export function showClimateRelevantField(kind: ContextIssueKind | string): boolean {
    return kind === ContextIssueKind.CLIMATE_CHANGE_DETERMINATION
}

export function showIssueTypeField(kind: ContextIssueKind | string): boolean {
    return kind === ContextIssueKind.ISSUE
}

export function isClimateRelevantRequired(kind: ContextIssueKind | string): boolean {
    return kind === ContextIssueKind.CLIMATE_CHANGE_DETERMINATION
}

export function isIssueTypeRequired(kind: ContextIssueKind | string): boolean {
    return kind === ContextIssueKind.ISSUE
}

export type IssueFormAuxValidation = {
    issueType?: string | null
    climateRelevant?: boolean | null
}

export function validateIssueKindFields(
    kind: ContextIssueKind | string,
    aux: IssueFormAuxValidation
): string | null {
    if (isIssueTypeRequired(kind) && !aux.issueType) {
        return 'issue_type_required'
    }
    if (isClimateRelevantRequired(kind) && aux.climateRelevant == null) {
        return 'climate_relevant_required'
    }
    if (!isClimateRelevantRequired(kind) && aux.climateRelevant != null) {
        return 'climate_relevant_not_allowed'
    }
    return null
}