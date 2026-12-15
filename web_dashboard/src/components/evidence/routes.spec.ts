import { describe, expect, it } from 'vitest'
import { evidenceBinderRoutes } from './routes'

describe('evidenceBinderRoutes (AC-6)', () => {
    it('declares route meta for agent helper', () => {
        expect(evidenceBinderRoutes).toHaveLength(1)
        const route = evidenceBinderRoutes[0]
        expect(route.path).toBe('/check/evidence-binder')
        expect(route.name).toBe('Evidence Binder')
        expect(route.meta?.subject).toBe('evidence_binder')
        expect(route.meta?.actions).toContain('read')
        expect(route.meta?.purpose).toMatch(/per-clause/i)
    })
})