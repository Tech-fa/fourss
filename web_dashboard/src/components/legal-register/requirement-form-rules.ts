import type { LegalApplicability } from './endpoints'

export type RequirementFormValues = {
    section: string
    summary: string
    topicId: string
    applicability: LegalApplicability | ''
    applicabilityRationale: string
    allSites: boolean
    ownerId: string
    teamId: number | null
    instrumentId?: string
}

export type RequirementFormRuleMessage = string | true

export function validateRequirementSection(section: string): RequirementFormRuleMessage {
    return section?.trim() ? true : 'legalRegister.requirement.form.section_required'
}

export function validateRequirementSummary(summary: string): RequirementFormRuleMessage {
    return summary?.trim() ? true : 'legalRegister.requirement.form.summary_required'
}

export function validateRequirementTopic(topicId: string): RequirementFormRuleMessage {
    return topicId ? true : 'legalRegister.requirement.form.topic_required'
}

export function validateRequirementApplicability(
    applicability: LegalApplicability | '',
): RequirementFormRuleMessage {
    return applicability ? true : 'legalRegister.requirement.form.applicability_required'
}

export function validateRequirementRationale(
    applicability: LegalApplicability | '',
    rationale: string,
): RequirementFormRuleMessage {
    if (applicability !== 'partly' && applicability !== 'not_applicable') return true
    return rationale?.trim() ? true : 'legalRegister.requirement.form.rationale_required'
}

export function validateRequirementOwner(ownerId: string): RequirementFormRuleMessage {
    return ownerId ? true : 'legalRegister.requirement.form.owner_required'
}

export function validateRequirementTeam(teamId: number | null): RequirementFormRuleMessage {
    return teamId != null && teamId > 0 ? true : 'legalRegister.requirement.form.team_required'
}

export function validateRequirementInstrument(instrumentId?: string): RequirementFormRuleMessage {
    return instrumentId ? true : 'legalRegister.requirement.form.instrument_required'
}

export function requirementFormIsValid(
    values: RequirementFormValues,
    options?: { requireInstrument?: boolean },
): boolean {
    const checks = [
        validateRequirementSection(values.section),
        validateRequirementSummary(values.summary),
        validateRequirementTopic(values.topicId),
        validateRequirementApplicability(values.applicability),
        validateRequirementRationale(values.applicability, values.applicabilityRationale),
        validateRequirementOwner(values.ownerId),
        validateRequirementTeam(values.teamId),
    ]
    if (options?.requireInstrument !== false) {
        checks.push(validateRequirementInstrument(values.instrumentId))
    }
    return checks.every((c) => c === true)
}