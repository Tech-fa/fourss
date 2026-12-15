import { describe, expect, it } from 'vitest'
import { hazardsRoutes } from './routes'

describe('hazards routes', () => {
    it('declares name, subject or subjects, actions, and purpose on every route', () => {
        for (const route of hazardsRoutes) {
            expect(route.name).toBeTruthy()
            const meta = route.meta as {
                subject?: string
                subjects?: string[]
                actions?: string[]
                purpose?: string
            }
            const subject = meta?.subject
            const subjects = meta?.subjects
            expect(subject || subjects?.length).toBeTruthy()
            expect(meta?.actions?.length).toBeGreaterThan(0)
            expect(meta?.purpose).toBeTruthy()
        }
    })
})