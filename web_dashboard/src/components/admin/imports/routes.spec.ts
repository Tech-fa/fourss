import { describe, expect, it } from 'vitest'
import { importsRoutes } from './routes'

describe('imports routes (AC-9)', () => {
    it('declares admin imports route metadata', () => {
        expect(importsRoutes).toHaveLength(1)
        const route = importsRoutes[0]
        expect(route.path).toBe('/admin/imports')
        expect(route.name).toBe('Imports')
        expect(route.meta?.subject).toBe('imports')
        expect(route.meta?.actions).toEqual(['read', 'create'])
        expect(route.meta?.purpose).toMatch(/only the user clicks Commit/i)
    })
})