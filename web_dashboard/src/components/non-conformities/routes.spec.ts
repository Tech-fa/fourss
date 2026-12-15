import { describe, expect, it } from 'vitest'
import { nonConformityRoutes } from './routes'

describe('non-conformity routes', () => {
    it('declares name, permissions, and purpose on every route', () => {
        for (const route of nonConformityRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.purpose).toBeTruthy()
            const hasSubject =
                route.meta?.subject ||
                (route.meta?.subjects && route.meta.subjects.length > 0)
            expect(hasSubject, route.path).toBeTruthy()
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
        }
    })

    it('includes nc_cause_categories on settings route', () => {
        const settings = nonConformityRoutes.find(
            (r) => r.path === '/act/non-conformities/settings'
        )
        expect(settings?.meta?.subjects).toContain('nc_cause_categories')
    })
})