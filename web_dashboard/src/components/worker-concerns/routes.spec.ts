import { describe, expect, it } from 'vitest'
import {
    CONCERNS_LIST_PATH,
    CONCERNS_SUBMIT_PATH,
    concernDetailPath,
    workerConcernsRoutes,
} from './routes'

describe('worker concerns routes', () => {
    it('registers detail before the list path would capture settings', () => {
        const paths = workerConcernsRoutes.map((route) => route.path)
        expect(paths).toContain(CONCERNS_SUBMIT_PATH)
        expect(paths.indexOf(`${CONCERNS_LIST_PATH}/:id`)).toBeLessThan(
            paths.indexOf(CONCERNS_LIST_PATH)
        )
        expect(concernDetailPath('wc-1')).toBe('/do/concerns/wc-1')
    })

    it('declares name, meta.actions, subject where required, and purpose on every route', () => {
        for (const route of workerConcernsRoutes) {
            expect(route.name, route.path).toBeTruthy()
            expect(route.meta?.purpose).toBeTruthy()
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            const meta = route.meta as { subject?: string }
            if (route.path.startsWith('/do/concerns/new')) continue
            if (route.path === '/do/concerns/my') continue
            if (route.path === '/do/concerns/track') continue
            expect(meta.subject).toBeTruthy()
        }
    })
})