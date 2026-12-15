import { describe, expect, it } from 'vitest'
import { hoursWorkedRoutes } from './routes'

describe('hours-worked routes', () => {
    it('declares name, subject, actions, and purpose on every route', () => {
        for (const route of hoursWorkedRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.subject).toBe('hours_worked')
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})