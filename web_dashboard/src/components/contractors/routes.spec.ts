import { describe, expect, it } from 'vitest'
import { contractorsRoutes } from './routes'

describe('contractors routes', () => {
    it('declares name, subject, actions, and purpose on every route', () => {
        for (const route of contractorsRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.subject).toBe('contractors')
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})