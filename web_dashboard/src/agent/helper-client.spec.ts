import { afterEach, describe, expect, it, vi } from 'vitest'
import { SUBMIT_FORM_REFUSAL } from './confirmation'

vi.mock('@/components/ai/store/useAiStatus', () => ({
    fetchAiStatusIfPossible: vi.fn().mockResolvedValue(undefined),
    isAgentHelperFeatureOn: () => true,
    useAiStatusStore: () => ({
        agentHelper: true,
        loaded: true,
        fetchStatus: vi.fn(),
    }),
}))
import {
    agentHelperAuthChanged,
    agentHelperState,
    bootAgentHelper,
    endAgentHelperSession,
    executeAgentCall,
    setAgentHelperEnabled
} from './helper-client'

vi.mock('@/util/runtime-config', () => ({
    getRuntimeConfig: () => ({ apiUrl: 'https://api.example.com', docUrl: '' })
}))

function jsonResponse(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' }
    })
}

function abortError() {
    return Object.assign(new Error('aborted'), { name: 'AbortError' })
}

function hang(signal?: AbortSignal) {
    return new Promise<Response>((_resolve, reject) => {
        const abort = () => reject(abortError())
        if (signal?.aborted) {
            abort()
            return
        }
        signal?.addEventListener('abort', abort)
    })
}

describe('agent helper client', () => {
    afterEach(async () => {
        delete window.__buhoHost
        endAgentHelperSession()
        sessionStorage.clear()
        localStorage.removeItem('auth')
        localStorage.removeItem('fourss.agentHelper.mcp')
        vi.unstubAllGlobals()
        delete window.__appControl
        delete window.__appControlHooks
        delete window.__bindAgentPageLinks
        delete window.__buhoOffer
        document.body.innerHTML = ''
    })

    it('connects automatically in a regular browser when signed in', async () => {
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
            const url = String(input)
            if (url.includes('/session')) {
                return Promise.resolve(jsonResponse({ token: 'secret' }))
            }
            if (url.includes('/wait')) return hang(init?.signal ?? undefined)
            return Promise.resolve(jsonResponse({ ok: true }))
        })
        vi.stubGlobal('fetch', fetchMock)

        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
        expect(agentHelperState().mcpUrl).toContain('token=secret')
    })

    it('turns the helper on inside Buho and keeps it on', async () => {
        window.__buhoHost = true
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        vi.stubGlobal(
            'fetch',
            vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input)
                if (url.includes('/session')) return Promise.resolve(jsonResponse({ token: 'secret' }))
                if (url.includes('/wait')) return hang(init?.signal ?? undefined)
                return Promise.resolve(jsonResponse({ ok: true }))
            })
        )

        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
        expect(window.__buhoOffer?.mcp?.url).toContain('token=secret')

        await setAgentHelperEnabled(false)

        expect(agentHelperState().status).toBe('connected')
        expect(window.__buhoOffer?.mcp?.url).toContain('token=secret')
    })

    it('connects inside Buho after sign-in', async () => {
        window.__buhoHost = true
        let signedIn = false
        vi.stubGlobal(
            'fetch',
            vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input)
                if (url.includes('/session')) {
                    return Promise.resolve(signedIn ? jsonResponse({ token: 'secret' }) : jsonResponse({ error: 'no' }, 401))
                }
                if (url.includes('/wait')) return hang(init?.signal ?? undefined)
                return Promise.resolve(jsonResponse({ ok: true }))
            })
        )

        bootAgentHelper({ push: async () => undefined })
        await vi.waitFor(() => expect(agentHelperState().status).toBe('unavailable'))
        expect(agentHelperState().message).toBe('Sign in to connect the agent helper.')

        signedIn = true
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        agentHelperAuthChanged()

        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
    })

    it('connects in a regular browser after sign-in', async () => {
        let signedIn = false
        vi.stubGlobal(
            'fetch',
            vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input)
                if (url.includes('/session')) {
                    return Promise.resolve(signedIn ? jsonResponse({ token: 'secret' }) : jsonResponse({ error: 'no' }, 401))
                }
                if (url.includes('/wait')) return hang(init?.signal ?? undefined)
                return Promise.resolve(jsonResponse({ ok: true }))
            })
        )

        bootAgentHelper({ push: async () => undefined })
        await vi.waitFor(() => expect(agentHelperState().status).toBe('unavailable'))

        signedIn = true
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        agentHelperAuthChanged()

        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
    })

    it('keeps the Fourss tools connected when a wait fails inside Buho', async () => {
        window.__buhoHost = true
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        let waits = 0
        vi.stubGlobal(
            'fetch',
            vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input)
                if (url.includes('/session')) return Promise.resolve(jsonResponse({ token: 'secret' }))
                if (url.includes('/wait')) {
                    waits += 1
                    if (waits === 1) return Promise.reject(new TypeError('network'))
                    return hang(init?.signal ?? undefined)
                }
                return Promise.resolve(jsonResponse({ ok: true }))
            })
        )

        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(waits).toBe(2), { timeout: 3000 })
        expect(agentHelperState().status).toBe('connected')
        expect(window.__buhoOffer?.mcp?.url).toContain('token=secret')
    })

    it('restores the helper after reload', async () => {
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
            const url = String(input)
            if (url.includes('/session')) {
                return Promise.resolve(jsonResponse({ token: 'secret' }))
            }
            if (url.includes('/wait')) return hang(init?.signal ?? undefined)
            return Promise.resolve(jsonResponse({ ok: true }))
        })
        vi.stubGlobal('fetch', fetchMock)

        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.example.com/__agent-helper/session',
            expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({ authorization: 'Bearer browser-token' })
            })
        )
        expect(agentHelperState().mcpUrl).toBe('https://api.example.com/__agent-helper/mcp?token=secret')
        expect(agentHelperState().enabled).toBe(true)
        expect(window.__buhoOffer).toEqual({
            mcp: { name: 'fourss', url: 'https://api.example.com/__agent-helper/mcp?token=secret' }
        })
    })

    it('reuses the token saved for this login', async () => {
        localStorage.setItem(
            'auth',
            JSON.stringify({ token: 'Bearer browser-token', userDetails: { id: 'user-1' } })
        )
        localStorage.setItem(
            'fourss.agentHelper.mcp',
            JSON.stringify({ userId: 'user-1', token: 'stored-token' })
        )
        const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
            const url = String(input)
            if (url.includes('/session') && !url.includes('/session/end')) {
                return Promise.resolve(jsonResponse({ token: 'stored-token' }))
            }
            if (url.includes('/wait')) return hang(init?.signal ?? undefined)
            return Promise.resolve(jsonResponse({ ok: true }))
        })
        vi.stubGlobal('fetch', fetchMock)

        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.example.com/__agent-helper/session',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({ token: 'stored-token' })
            })
        )
        expect(agentHelperState().mcpUrl).toBe('https://api.example.com/__agent-helper/mcp?token=stored-token')
        expect(JSON.parse(localStorage.getItem('fourss.agentHelper.mcp') || '')).toEqual({
            userId: 'user-1',
            token: 'stored-token'
        })
    })

    it('does not send a token saved for a different login', async () => {
        localStorage.setItem(
            'auth',
            JSON.stringify({ token: 'Bearer browser-token', userDetails: { id: 'user-2' } })
        )
        localStorage.setItem(
            'fourss.agentHelper.mcp',
            JSON.stringify({ userId: 'user-1', token: 'stored-token' })
        )
        const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
            const url = String(input)
            if (url.includes('/session')) return Promise.resolve(jsonResponse({ token: 'fresh-token' }))
            if (url.includes('/wait')) return hang(init?.signal ?? undefined)
            return Promise.resolve(jsonResponse({ ok: true }))
        })
        vi.stubGlobal('fetch', fetchMock)

        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.example.com/__agent-helper/session',
            expect.objectContaining({ method: 'POST', body: '{}' })
        )
        expect(JSON.parse(localStorage.getItem('fourss.agentHelper.mcp') || '')).toEqual({
            userId: 'user-2',
            token: 'fresh-token'
        })
    })

    it('drops the saved token when the login ends', async () => {
        localStorage.setItem(
            'auth',
            JSON.stringify({ token: 'Bearer browser-token', userDetails: { id: 'user-1' } })
        )
        localStorage.setItem(
            'fourss.agentHelper.mcp',
            JSON.stringify({ userId: 'user-1', token: 'stored-token' })
        )
        const fetchMock = vi.fn(async () => jsonResponse({ ok: true }))
        vi.stubGlobal('fetch', fetchMock)

        endAgentHelperSession()

        expect(localStorage.getItem('fourss.agentHelper.mcp')).toBeNull()
        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.example.com/__agent-helper/session/end',
            expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({ authorization: 'Bearer browser-token' })
            })
        )
    })

    it('fills the open page and refuses to confirm it', async () => {
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        document.body.innerHTML = '<button type="button">Save</button>'
        let clicked = false
        document.querySelector('button')?.addEventListener('click', () => {
            clicked = true
        })
        const calls: string[] = []
        window.__appControl = {
            call: (name) => {
                calls.push(name)
                return { set: [name] }
            }
        }
        const results: Array<{ ok?: boolean; error?: string }> = []
        let waits = 0
        vi.stubGlobal(
            'fetch',
            vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input)
                if (url.includes('/session')) {
                    return Promise.resolve(
                        jsonResponse({
                            token: 'secret',
                            mcpUrl: 'http://127.0.0.1:3003/__agent-helper/mcp?token=secret'
                        })
                    )
                }
                if (url.includes('/result')) {
                    results.push(JSON.parse(String(init?.body)))
                    return Promise.resolve(jsonResponse({ ok: true }))
                }
                if (url.includes('/wait')) {
                    waits += 1
                    if (waits === 1) {
                        return Promise.resolve(
                            jsonResponse({
                                pageId: 'p1',
                                call: { id: 'c1', name: 'submit_form', args: { button: 'Save' } }
                            })
                        )
                    }
                    if (waits === 2) {
                        return Promise.resolve(
                            jsonResponse({
                                pageId: 'p1',
                                call: { id: 'c2', name: 'set_fields', args: { fields: { Title: 'Policy' } } }
                            })
                        )
                    }
                    return hang(init?.signal ?? undefined)
                }
                return Promise.resolve(jsonResponse({ ok: true }))
            })
        )

        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(results).toHaveLength(2))
        expect(results[0]).toMatchObject({ ok: false, error: SUBMIT_FORM_REFUSAL })
        expect(results[1]).toMatchObject({ ok: true })
        expect(calls).toEqual(['set_fields'])
        expect(clicked).toBe(false)
    })

    it('opens a page inside the app and does not leave the navigation target for the agent', async () => {
        const router = { push: vi.fn(async () => undefined) }
        window.__appControl = {
            call: () => ({
                path: '/plan/documents',
                navigateTo: `${window.location.origin}/plan/documents`
            })
        }

        const answer = await executeAgentCall({ name: 'navigate', args: { path: '/plan/documents' } }, router)

        expect(router.push).toHaveBeenCalledWith('/plan/documents')
        expect(answer.ok).toBe(true)
        if (answer.ok) expect(answer.result).not.toHaveProperty('navigateTo')
    })

    it('reports unavailable when the dev server has no helper', async () => {
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'missing' }, 404)))
        bootAgentHelper({ push: async () => undefined })

        await vi.waitFor(() => expect(agentHelperState().status).toBe('unavailable'))
        expect(agentHelperState().enabled).toBe(false)
        expect(agentHelperState().message).toBe(HELPER_UNAVAILABLE)
    })

    it('stops driving the tab when the page closes and reconnects from the back-forward cache', async () => {
        localStorage.setItem('auth', JSON.stringify({ token: 'Bearer browser-token' }))
        const calls: string[] = []
        let waits = 0
        vi.stubGlobal(
            'fetch',
            vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
                const url = String(input)
                calls.push(url)
                if (url.includes('/session')) {
                    return Promise.resolve(
                        jsonResponse({
                            token: 'secret',
                            mcpUrl: 'http://127.0.0.1:3003/__agent-helper/mcp?token=secret'
                        })
                    )
                }
                if (url.includes('/release')) return Promise.resolve(jsonResponse({ ok: true }))
                if (url.includes('/wait')) {
                    waits += 1
                    if (waits === 1) return Promise.resolve(jsonResponse({ pageId: 'p1', idle: true }))
                    return hang(init?.signal ?? undefined)
                }
                return Promise.resolve(jsonResponse({ ok: true }))
            })
        )
        bootAgentHelper({ push: async () => undefined })
        await vi.waitFor(() => expect(waits).toBeGreaterThan(1))

        window.dispatchEvent(new Event('pagehide'))

        await vi.waitFor(() => expect(calls.some((url) => url.includes('/release'))).toBe(true))
        expect(agentHelperState().status).toBe('off')
        expect(window.__buhoOffer).toBeUndefined()

        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
        await vi.waitFor(() => expect(agentHelperState().status).toBe('connected'))
    })
})

const HELPER_UNAVAILABLE = 'Could not reach the agent helper.'