import { describe, expect, it } from 'vitest'
import { legalRegisterRoutes } from './routes'

describe('legal register routes', () => {
    it('declares name, subject or subjects, actions, and purpose on every route', () => {
        for (const route of legalRegisterRoutes) {
            expect(route.name).toBeTruthy()
            const meta = route.meta as {
                subject?: string
                subjects?: string[]
            } | undefined
            const subject = meta?.subject
            const subjects = meta?.subjects
            expect(subject || subjects?.length).toBeTruthy()
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})