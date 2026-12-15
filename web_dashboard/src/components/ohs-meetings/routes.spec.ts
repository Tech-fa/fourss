import { describe, expect, it } from 'vitest'
import { ohsMeetingsRoutes } from './routes'

describe('ohsMeetingsRoutes (AC-9)', () => {
    it('declares name, meta.subject, meta.actions and meta.purpose on every route', () => {
        const missing: string[] = []
        for (const route of ohsMeetingsRoutes) {
            if (!route.name || !route.meta?.subject || !route.meta?.actions?.length || !route.meta?.purpose) {
                missing.push(route.path)
            }
            expect(route.meta?.subject).toBe('ohs_meetings')
        }
        expect(missing).toEqual([])
    })
})