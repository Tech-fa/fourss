import { describe, expect, it } from 'vitest'
import { jobRolesRoutes } from './routes'

describe('job roles routes', () => {
    it('declares name, subject, actions, and purpose', () => {
        for (const route of jobRolesRoutes) {
            expect(route.name).toBe('Job Roles')
            expect(route.meta?.subject).toBe('job_roles')
            expect(route.meta?.actions?.length).toBeGreaterThan(0)
            expect(route.meta?.purpose).toBeTruthy()
        }
    })
})