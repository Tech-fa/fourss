import { describe, expect, it } from 'vitest'
import { collectVisibleNumbers, filterClauseTree } from './clause-tree-utils'
import type { PublicClause } from './endpoints'

const sampleClauses: PublicClause[] = [
    {
        id: 'c6',
        parentId: null,
        number: '6',
        title: 'Planning',
        kind: 'clause',
        sortOrder: 1,
        depth: 0,
        guidance: null,
        applicable: true
    },
    {
        id: 'c61',
        parentId: 'c6',
        number: '6.1',
        title: 'Actions to address risks and opportunities',
        kind: 'clause',
        sortOrder: 2,
        depth: 1,
        guidance: null,
        applicable: true
    },
    {
        id: 'c612',
        parentId: 'c61',
        number: '6.1.2',
        title: 'Hazard identification',
        kind: 'clause',
        sortOrder: 3,
        depth: 2,
        guidance: null,
        applicable: false
    }
]

describe('ClauseTree search', () => {
    it('shows a matching clause number and its ancestors', () => {
        const visible = filterClauseTree(sampleClauses, '6.1.2')
        expect(visible.has('c612')).toBe(true)
        expect(visible.has('c61')).toBe(true)
        expect(visible.has('c6')).toBe(true)
        expect(collectVisibleNumbers(sampleClauses, '6.1.2')).toEqual(
            expect.arrayContaining(['6', '6.1', '6.1.2'])
        )
    })

    it('shows clauses whose title matches and keeps ancestor chain', () => {
        const visible = filterClauseTree(sampleClauses, 'hazard')
        expect(visible.has('c612')).toBe(true)
        expect(visible.has('c61')).toBe(true)
        expect(visible.has('c6')).toBe(true)
    })
})