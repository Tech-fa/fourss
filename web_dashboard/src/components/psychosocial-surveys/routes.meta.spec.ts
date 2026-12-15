import { describe, expect, it } from 'vitest'
import { psychosocialSurveyRoutes, ROUTES_WITHOUT_PERMISSION_META } from './routes'

describe('psychosocial survey routes meta (D7)', () => {
    it('every route has name, meta.purpose, and permission meta unless worker-only', () => {
        for (const route of psychosocialSurveyRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.purpose, route.path).toBeTruthy()
            if (ROUTES_WITHOUT_PERMISSION_META.has(route.name as string)) {
                continue
            }
            const meta = route.meta as { subject?: string; subjects?: string[]; actions?: string[] }
            const subject = meta?.subject
            const subjects = meta?.subjects
            expect(subject || subjects?.length, route.path).toBeTruthy()
            expect(route.meta?.actions?.length, route.path).toBeGreaterThan(0)
        }
    })
})