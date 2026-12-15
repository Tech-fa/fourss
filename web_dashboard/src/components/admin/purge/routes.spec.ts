import { describe, expect, it } from 'vitest'
import { purgeRoutes } from './routes'

describe('purge routes (AC-9)', () => {
    it('declares admin purge route metadata', () => {
        expect(purgeRoutes).toHaveLength(1)
        const route = purgeRoutes[0]
        expect(route.path).toBe('/admin/purge')
        expect(route.name).toBe('Purge')
        expect(route.meta?.subject).toBe('purge')
        expect(route.meta?.actions).toEqual(['read', 'delete'])
        expect(route.meta?.purpose).toMatch(/Agents must not purge/)
    })
})