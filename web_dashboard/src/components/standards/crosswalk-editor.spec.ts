import { describe, expect, it } from 'vitest'
import { STANDARDS_LIBRARY_PATH, standardsRoutes } from './routes'

describe('crosswalk editor routes (AC-8)', () => {
    it('registers the crosswalk editor route', () => {
        const route = standardsRoutes.find((r) => r.path === '/plan/standards/crosswalks')
        expect(route?.name).toBe('Standards Crosswalks')
        expect(route?.meta?.subject).toBe('standard_crosswalks')
        expect(route?.meta?.purpose).toContain('Map clauses')
    })

    it('keeps library path helper', () => {
        expect(STANDARDS_LIBRARY_PATH).toBe('/plan/standards/library')
    })
})