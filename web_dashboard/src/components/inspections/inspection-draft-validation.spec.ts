import { describe, expect, it } from 'vitest'
import {
    countDraftItems,
    validateDraftItem,
    validateDraftSections,
} from './inspection-draft-validation'

describe('inspection draft validation', () => {
    it('refuses number min greater than max', () => {
        expect(
            validateDraftItem({
                answerType: 'number',
                minValue: 26,
                maxValue: 18,
                sortOrder: 0,
            }),
        ).toBe('INSPECTION_008')
    })

    it('refuses signature item with min', () => {
        expect(
            validateDraftItem({
                answerType: 'signature',
                minValue: 1,
                maxValue: null,
                sortOrder: 0,
            }),
        ).toBe('INSPECTION_009')
    })

    it('refuses non-contiguous section order', () => {
        expect(
            validateDraftSections([
                { sortOrder: 0, items: [{ answerType: 'text', sortOrder: 0 }] },
                { sortOrder: 2, items: [{ answerType: 'text', sortOrder: 0 }] },
            ]),
        ).toBe('INSPECTION_010')
    })

    it('accepts all five answer types in a valid draft', () => {
        const sections = [
            {
                sortOrder: 0,
                items: [
                    { answerType: 'ok_deficient_na' as const, sortOrder: 0 },
                    { answerType: 'number' as const, minValue: 18, maxValue: 26, sortOrder: 1 },
                    { answerType: 'text' as const, sortOrder: 2 },
                    { answerType: 'photo' as const, sortOrder: 3 },
                    { answerType: 'signature' as const, sortOrder: 4 },
                ],
            },
        ]
        expect(validateDraftSections(sections)).toBeNull()
        expect(countDraftItems(sections)).toBe(5)
    })
})