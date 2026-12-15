import { describe, expect, it } from 'vitest'
import { workerConcernsRoutes } from '@/components/worker-concerns/routes'
import { routePermissionSubjects, routeRequiresPermissionCheck } from './permission-meta'

describe('route permission meta', () => {
    it('skips permission check for signed-in-only routes without a subject', () => {
        const submit = workerConcernsRoutes.find((r) => r.name === 'SubmitWorkerConcern')
        expect(submit?.meta).toBeTruthy()
        expect(routePermissionSubjects(submit!.meta!)).toEqual([])
        expect(routeRequiresPermissionCheck(submit!.meta!)).toBe(false)
    })

    it('enforces permissions when subject and actions are set', () => {
        const list = workerConcernsRoutes.find((r) => r.name === 'WorkerConcernsList')
        expect(routeRequiresPermissionCheck(list!.meta!)).toBe(true)
        expect(routePermissionSubjects(list!.meta!)).toContain('worker_concerns')
    })
})