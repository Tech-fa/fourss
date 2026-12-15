import { describe, expect, it } from 'vitest'
import { sortControlsByHierarchy } from './risk-controls-utils'

describe('risk-controls helpers', () => {
    it('sorts controls by hierarchy of controls order', () => {
        const sorted = sortControlsByHierarchy([
            { id: '1', description: 'gloves', hierarchyLevel: 'ppe', legalRequirementIds: [] },
            {
                id: '2',
                description: 'guard',
                hierarchyLevel: 'engineering',
                legalRequirementIds: []
            },
            {
                id: '3',
                description: 'remove hazard',
                hierarchyLevel: 'elimination',
                legalRequirementIds: []
            }
        ])
        expect(sorted.map((c) => c.hierarchyLevel)).toEqual([
            'elimination',
            'engineering',
            'ppe'
        ])
    })
})