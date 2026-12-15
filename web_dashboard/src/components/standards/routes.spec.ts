import { describe, expect, it } from 'vitest'
import { STANDARDS_LIBRARY_PATH, standardsRoutes, versionClausesPath } from './routes'

describe('standards routes', () => {
    it('registers the library before the implementation detail route', () => {
        const paths = standardsRoutes.map((route) => route.path)
        expect(paths.indexOf(STANDARDS_LIBRARY_PATH)).toBeLessThan(
            paths.indexOf('/plan/standards/:id')
        )
        expect(versionClausesPath('ver-1')).toBe('/plan/standards/library/ver-1')
    })

    it('declares name, subject, actions, and purpose on library routes', () => {
        for (const route of standardsRoutes) {
            expect(route.name).toBeTruthy()
            expect(route.meta?.purpose).toBeTruthy()
            if (route.path.startsWith('/share/')) continue
            const meta = route.meta as { subject?: string; subjects?: string[] }
            expect(meta.subject || meta.subjects).toBeTruthy()
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
        }
    })
})