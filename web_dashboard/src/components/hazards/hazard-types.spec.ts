import { describe, expect, it } from 'vitest'
import { flattenHazardTypesForSelect } from './hazard-type-utils'
import type { HazardType } from './endpoints'

describe('hazard type tree', () => {
    it('flattens nested categories for select labels', () => {
        const tree: HazardType[] = [
            {
                id: 'p1',
                name: 'Psychosocial',
                code: 'psychosocial',
                isSystem: true,
                children: [
                    {
                        id: 'c1',
                        name: 'Harassment',
                        code: 'harassment',
                        isSystem: true,
                        parentId: 'p1'
                    }
                ]
            }
        ]
        const flat = flattenHazardTypesForSelect(tree)
        expect(flat).toHaveLength(2)
        expect(flat[1].label).toBe('Psychosocial › Harassment')
    })
})