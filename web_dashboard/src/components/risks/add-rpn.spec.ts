import { describe, expect, it } from 'vitest'
import { calculateMatrixMaxScore } from './matrix-builder'

describe('add-rpn score calculation', () => {
    it('multiplies selected factor scales for dialog preview', () => {
        const factors = {
            Likelihood: [
                { scale: 4, scaleName: 'Likely', selected: true },
                { scale: 1, scaleName: 'Rare', selected: false }
            ],
            Severity: [
                { scale: 3, scaleName: 'Moderate', selected: true },
                { scale: 1, scaleName: 'Negligible', selected: false }
            ]
        }
        const mapped = Object.values(factors).map((scales) => ({
            weight: 1,
            scales: scales.map((s) => ({ selected: true, scale: s.scale }))
        }))
        const { maxPossibleScore } = calculateMatrixMaxScore(mapped)
        const dialogScore = mapped
            .flatMap((f) => f.scales.filter((s) => s.selected))
            .reduce((acc, s) => acc * s.scale, 1)
        expect(dialogScore).toBe(12)
        expect(maxPossibleScore).toBe(12)
    })
})