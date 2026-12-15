import { describe, expect, it } from 'vitest'
import { SCORE_WARNING_I18N_KEYS, rpnBand, rpnScore } from './score-cards'

describe('score-cards helpers', () => {
    it('reads score and band from API RPN view', () => {
        const rpn = {
            score: 12,
            scaleIds: ['a'],
            band: { title: 'High', colour: '#f00', aboveThreshold: true },
            factors: []
        }
        expect(rpnScore(rpn)).toBe(12)
        expect(rpnBand(rpn)?.title).toBe('High')
    })

    it('treats zero score as unset', () => {
        expect(rpnScore({ score: 0 })).toBeNull()
    })

    it('maps score warning codes to locale keys', () => {
        expect(SCORE_WARNING_I18N_KEYS.current_above_inherent).toBe(
            'risks.score_cards.warning_current_above_inherent'
        )
        expect(SCORE_WARNING_I18N_KEYS.residual_above_current).toBe(
            'risks.score_cards.warning_residual_above_current'
        )
    })
})