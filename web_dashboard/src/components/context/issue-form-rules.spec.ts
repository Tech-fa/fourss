import { describe, expect, it } from 'vitest'
import { ContextIssueKind } from './endpoints'
import {
    isClimateRelevantRequired,
    isIssueTypeRequired,
    showClimateRelevantField,
    showIssueTypeField,
    validateIssueKindFields,
} from './issue-form-rules'

describe('issue form kind rules (AC-8)', () => {
    it('shows issue type only for issues and climate relevance only for determination', () => {
        expect(showIssueTypeField(ContextIssueKind.ISSUE)).toBe(true)
        expect(showIssueTypeField(ContextIssueKind.CLIMATE_CHANGE_DETERMINATION)).toBe(false)
        expect(showClimateRelevantField(ContextIssueKind.CLIMATE_CHANGE_DETERMINATION)).toBe(true)
        expect(showClimateRelevantField(ContextIssueKind.ISSUE)).toBe(false)
    })

    it('requires climate_relevant only for climate_change_determination', () => {
        expect(isClimateRelevantRequired(ContextIssueKind.CLIMATE_CHANGE_DETERMINATION)).toBe(true)
        expect(isIssueTypeRequired(ContextIssueKind.ISSUE)).toBe(true)
        expect(
            validateIssueKindFields(ContextIssueKind.ISSUE, {
                issueType: null,
                climateRelevant: null,
            })
        ).toBe('issue_type_required')
        expect(
            validateIssueKindFields(ContextIssueKind.CLIMATE_CHANGE_DETERMINATION, {
                issueType: null,
                climateRelevant: null,
            })
        ).toBe('climate_relevant_required')
        expect(
            validateIssueKindFields(ContextIssueKind.ISSUE, {
                issueType: 'internal',
                climateRelevant: true,
            })
        ).toBe('climate_relevant_not_allowed')
    })
})