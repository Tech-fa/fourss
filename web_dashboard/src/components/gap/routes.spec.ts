import { describe, expect, it } from 'vitest'
import { gapRoutes } from './routes'

describe('gap routes', () => {
    it('declares name, subject, actions, and purpose on every route', () => {
        for (const route of gapRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.subject).toBeTruthy()
            expect(['gap_assessments', 'gap_templates', 'ai_suggestions']).toContain(
                route.meta?.subject,
            )
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})