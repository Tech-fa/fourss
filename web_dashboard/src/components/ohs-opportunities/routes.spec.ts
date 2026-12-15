import { describe, expect, it } from 'vitest'
import { ohsOpportunitiesRoutes } from './routes'

describe('ohsOpportunitiesRoutes (AC-7)', () => {
    it('declares name, meta.subject, meta.actions and meta.purpose on every route', () => {
        const missing: string[] = []
        for (const route of ohsOpportunitiesRoutes) {
            if (!route.name || !route.meta?.subject || !route.meta?.actions?.length || !route.meta?.purpose) {
                missing.push(route.path)
            }
            expect(route.meta?.subject).toBe('ohs_opportunities')
        }
        expect(missing).toEqual([])
    })
})