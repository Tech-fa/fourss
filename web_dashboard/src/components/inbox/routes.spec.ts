import { describe, expect, it, vi } from 'vitest'

vi.mock('./inbox.vue', () => ({ default: {} }))

import { INBOX_LIST_PATH, inboxRoutes } from './routes'
import { tasksRoutes } from '../tasks/routes'

describe('inbox routes (AC-5, AC-6)', () => {
    it('exposes /inbox with permission meta for the agent helper', () => {
        expect(INBOX_LIST_PATH).toBe('/inbox')
        expect(inboxRoutes).toHaveLength(1)
        const route = inboxRoutes[0]
        expect(route.name).toBe('Inbox')
        expect(route.meta?.subject).toBe('inbox')
        expect(route.meta?.actions).toEqual(['read'])
        expect(route.meta?.purpose).toMatch(/waiting on/i)
    })

    it('redirects /tasks to /inbox while keeping action detail routes', () => {
        const redirect = tasksRoutes.find((route) => route.path === '/tasks')
        expect(redirect?.redirect).toBe('/inbox')
        const paths = tasksRoutes.map((route) => route.path)
        expect(paths).toContain('/tasks/immediate-actions/:id')
        expect(paths).toContain('/tasks/corrective-actions/:id')
    })
})