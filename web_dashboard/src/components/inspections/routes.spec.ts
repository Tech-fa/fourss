import { describe, expect, it } from 'vitest'
import { inspectionRoutes } from './routes'

describe('inspection routes', () => {
    it('declares name, subject, actions, and purpose on every route', () => {
        for (const route of inspectionRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.subject).toBeTruthy()
            expect(['inspection_templates', 'equipment_types']).toContain(route.meta?.subject)
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})