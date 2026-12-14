import { describe, expect, it } from 'vitest'
import {
    calculateMatrixMaxScore,
    distributeMatrixRangeValues,
    type MatrixFactor
} from './matrix-builder'

const factors: MatrixFactor[] = [
    {
        weight: 1,
        scales: [
            { selected: true, scale: 5 },
            { selected: false, scale: 1 }
        ]
    },
    {
        weight: 1.5,
        scales: [
            { selected: true, scale: 4 },
            { selected: false, scale: 2 }
        ]
    }
]

describe('matrix-builder', () => {
    it('computes max score from selected scales and weights', () => {
        const { maxPossibleScore, selectedScales } = calculateMatrixMaxScore(factors)
        expect(selectedScales).toBe(2)
        expect(maxPossibleScore).toBeCloseTo(5 * 1 * 4 * 1.5)
    })

    it('distributes range bands up to max score', () => {
        const ranges = distributeMatrixRangeValues(factors, [
            { min: 0, max: 0, order: 0 },
            { min: 0, max: 0, order: 1 }
        ])
        expect(ranges[0].min).toBe(0)
        expect(ranges[1].max).toBe(calculateMatrixMaxScore(factors).maxPossibleScore)
    })
})