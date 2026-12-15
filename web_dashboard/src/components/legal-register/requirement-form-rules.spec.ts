import { describe, expect, it } from 'vitest'
import {
    requirementFormIsValid,
    validateRequirementRationale,
    validateRequirementSection,
} from './requirement-form-rules'

describe('requirement form rules', () => {
    it('requires section and summary', () => {
        expect(validateRequirementSection('')).toBe('legalRegister.requirement.form.section_required')
        expect(validateRequirementSection('s.1')).toBe(true)
    })

    it('requires rationale when partly or not applicable', () => {
        expect(validateRequirementRationale('partly', '')).toBe(
            'legalRegister.requirement.form.rationale_required',
        )
        expect(validateRequirementRationale('applicable', '')).toBe(true)
        expect(validateRequirementRationale('not_applicable', 'because')).toBe(true)
    })

    it('validates the full form', () => {
        expect(
            requirementFormIsValid({
                instrumentId: 'inst',
                section: 's.1',
                summary: 'Summary',
                topicId: 'topic',
                applicability: 'applicable',
                applicabilityRationale: '',
                allSites: true,
                ownerId: 'user',
                teamId: 1,
            }),
        ).toBe(true)
        expect(
            requirementFormIsValid({
                section: '',
                summary: '',
                topicId: '',
                applicability: '',
                applicabilityRationale: '',
                allSites: true,
                ownerId: '',
                teamId: null,
            }),
        ).toBe(false)
    })
})