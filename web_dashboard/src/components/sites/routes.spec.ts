import { describe, expect, it } from 'vitest'
import { sitesRoutes } from './routes'

describe('sites routes', () => {
    it('declares name, subject, actions, and purpose on every route', () => {
        for (const route of sitesRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.subject).toBe('sites')
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})