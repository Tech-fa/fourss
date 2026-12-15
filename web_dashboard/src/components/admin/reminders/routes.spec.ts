import { describe, expect, it } from 'vitest'
import { reminderRoutes } from './routes'

describe('reminderRoutes meta', () => {
    it('documents purpose and permissions for the reminders admin page', () => {
        for (const route of reminderRoutes) {
            expect(route.name).toBeTruthy()
            expect(route.meta?.subject).toBe('reminders')
            expect(route.meta?.actions).toContain('read')
            expect(route.meta?.purpose).toMatch(/reminder/i)
        }
    })
})