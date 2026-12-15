import { describe, expect, it } from 'vitest'
import { contextRoutes } from './routes'

describe('context routes', () => {
    it('declares name, subject, actions, and purpose on every route', () => {
        for (const route of contextRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.subject).toBeTruthy()
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})