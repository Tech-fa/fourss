import { describe, expect, it } from 'vitest'
import { evidenceRulesRoutes } from './routes'

describe('evidence rules routes (AC-9)', () => {
    it('declares admin evidence rules route metadata', () => {
        expect(evidenceRulesRoutes).toHaveLength(1)
        const route = evidenceRulesRoutes[0]
        expect(route.path).toBe('/admin/evidence-rules')
        expect(route.name).toBe('Evidence Rules')
        expect(route.meta?.subject).toBe('evidence_rules')
        expect(route.meta?.actions).toEqual(['read', 'create', 'update', 'delete'])
        expect(route.meta?.purpose).toMatch(/mapping rules/)
    })
})