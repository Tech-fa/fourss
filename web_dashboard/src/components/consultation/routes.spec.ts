import { describe, expect, it } from 'vitest'
import { consultationRoutes, CONSULTATION_REPORT_PATH } from './routes'

describe('consultation routes meta', () => {
    it('declares subject, actions, and purpose on the report route', () => {
        const report = consultationRoutes.find((r) => r.path === CONSULTATION_REPORT_PATH)
        expect(report?.name).toBeTruthy()
        expect(report?.meta?.subject).toBe('consultation_records')
        expect(report?.meta?.actions).toContain('read')
        expect(report?.meta?.purpose).toBeTruthy()
    })
})