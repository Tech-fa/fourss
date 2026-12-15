import { AUDIT_PROGRAM_GUIDE } from './audit-program'
import { INTEGRATIONS_GUIDE } from './integrations'
import { ORGANIZATION_SETUP_GUIDE } from './organization'
import { CONTEXT_REGISTER_GUIDE } from './context-register'
import { STANDARD_TRANSITION_GUIDE } from './standard-transition'
import { GAP_ASSESSMENT_GUIDE } from './gap-assessment'
import { READINESS_SCAN_GUIDE } from './readiness-scan'
import { EVIDENCE_BINDER_GUIDE } from './evidence-binder'
import { IMPORT_GUIDE } from './imports'
import { NON_CONFORMITY_GUIDE } from './non-conformity'
import { CONSULTATION_GUIDE } from './consultation'
import { DOCUMENT_EDITOR_RULE, HELPER_OFF_MESSAGE, LEAVE_CONFIRMATION_TO_THE_USER, PLATFORM_CONTEXT, STAY_ON_PAGE_RULE, SUBMIT_FORM_REFUSAL, TASK_GUIDE_DESCRIPTION, TASK_GUIDE_RULE } from './instructions'
import { CLAUSE_SUGGESTION_GUIDE } from './clause-suggestions'
import { NO_PROCEDURE, procedureForIntent } from './task-guide'
import { WORKER_CONCERNS_GUIDE } from './worker-concerns'
import { AgentHelperBroker, type HelperHttpRequest, type HelperHttpResponse } from './helper-broker'
import { LEGAL_REGISTER_GUIDE } from './legal-register'
import { DOCUMENT_REVIEW_GUIDE } from './document-review'

function signal() {
    return new AbortController().signal
}

function request(overrides: Partial<HelperHttpRequest> = {}): HelperHttpRequest {
    return {
        method: 'POST',
        path: '/__agent-helper/mcp',
        query: new URLSearchParams('token=secret'),
        host: '127.0.0.1:3003',
        origin: 'http://127.0.0.1:3003',
        site: 'same-origin',
        body: null,
        signal: signal(),
        ...overrides
    }
}

function mcp(name: string, args: Record<string, unknown> = {}, id = 1): HelperHttpRequest {
    return request({
        site: undefined,
        origin: undefined,
        body: {
            jsonrpc: '2.0',
            id,
            method: 'tools/call',
            params: { name, arguments: args }
        }
    })
}

function resultBody(response: HelperHttpResponse) {
    return (response.body as { result: { content: Array<{ text: string }>; isError?: boolean; structuredContent?: unknown } })
        .result
}

describe('agent helper broker', () => {
    it('tells a connected agent to stop before confirmation', async () => {
        const broker = new AgentHelperBroker('secret')
        const ready = await broker.handle(
            request({
                site: undefined,
                origin: undefined,
                body: {
                    jsonrpc: '2.0',
                    id: 1,
                    method: 'initialize',
                    params: { protocolVersion: '2025-03-26' }
                }
            })
        )
        const body = ready.body as { result: { instructions: string; serverInfo: { name: string } } }
        expect(body.result.serverInfo.name).toBe('app-helper')
        expect(body.result.instructions.startsWith(PLATFORM_CONTEXT)).toBe(true)
        expect(body.result.instructions).toContain(TASK_GUIDE_RULE)
        expect(body.result.instructions).toContain(DOCUMENT_EDITOR_RULE)
        expect(body.result.instructions).toContain(LEAVE_CONFIRMATION_TO_THE_USER)
        expect(body.result.instructions).toContain(STAY_ON_PAGE_RULE)
        expect(body.result.instructions).not.toContain(AUDIT_PROGRAM_GUIDE)
        expect(body.result.instructions).not.toContain(NON_CONFORMITY_GUIDE)
        expect(body.result.instructions).not.toContain(INTEGRATIONS_GUIDE)
        expect(body.result.instructions).not.toContain('Creating an audit program')
        expect(body.result.instructions).not.toContain('then submit_form')

        const listed = await broker.handle(
            request({
                site: undefined,
                origin: undefined,
                body: { jsonrpc: '2.0', id: 2, method: 'tools/list' }
            })
        )
        const tools = (listed.body as { result: { tools: Array<{ name: string; description: string }> } }).result.tools
        expect(tools.map((tool) => tool.name)).toEqual([
            'task_guide',
            'list_pages',
            'navigate',
            'describe_page',
            'api_access',
            'set_fields',
            'select_option',
            'document_blocks',
            'document_apply',
            'apply_playground',
            'submit_form'
        ])
        expect(tools.find((tool) => tool.name === 'set_fields')?.description).toContain(
            'This does not write the document.'
        )
        expect(tools.find((tool) => tool.name === 'document_apply')?.description).toContain('create.heading')
        expect(tools.find((tool) => tool.name === 'api_access')?.description).toContain('localStorage')
        expect(tools.find((tool) => tool.name === 'apply_playground')?.description).toContain('It does not publish.')
        expect(tools.find((tool) => tool.name === 'select_option')?.description).toContain('multi-select')
        expect(tools.find((tool) => tool.name === 'describe_page')?.description).toContain('every select')
        expect(tools.find((tool) => tool.name === 'submit_form')?.description).toBe(SUBMIT_FORM_REFUSAL)
        expect(tools.find((tool) => tool.name === 'task_guide')?.description).toBe(TASK_GUIDE_DESCRIPTION)
        expect(tools.find((tool) => tool.name === 'task_guide')?.description).not.toContain('audit program')
    })

    it('returns only the procedure that matches the request', async () => {
        const broker = new AgentHelperBroker('secret', { waitMs: 30 })
        const waiting = broker.handle(request({ path: '/__agent-helper/wait', body: {} }))

        const documents = await broker.handle(
            mcp('task_guide', { intent: 'Build the quality manual and the document control procedure.' })
        )
        expect(resultBody(documents).isError).toBe(false)
        expect(resultBody(documents).content[0].text).toBe(NO_PROCEDURE)
        expect(resultBody(documents).content[0].text).not.toContain('Creating an audit program')
        expect(resultBody(documents).content[0].text).not.toContain('Working a non-conformity')
        expect(resultBody(documents).content[0].text).not.toContain('A connection is one row')

        const review = await broker.handle(mcp('task_guide', { intent: 'Please audit this document for completeness.' }))
        expect(resultBody(review).content[0].text).toBe(NO_PROCEDURE)

        const compareVersions = await broker.handle(
            mcp('task_guide', { intent: 'compare version 2 and version 5 of the fire procedure' })
        )
        expect(resultBody(compareVersions).content[0].text).toBe(NO_PROCEDURE)

        const audit = await broker.handle(
            mcp('task_guide', { intent: 'Create an internal audit program for ISO 9001.' })
        )
        expect(resultBody(audit).content[0].text).toContain(AUDIT_PROGRAM_GUIDE)

        const issueReport = await broker.handle(
            mcp('task_guide', { intent: 'issue the audit report for the March internal audit' })
        )
        expect(resultBody(issueReport).content[0].text).toContain(AUDIT_PROGRAM_GUIDE)
        expect(resultBody(issueReport).content[0].text).toContain('report/issue')

        const clauseLinks = await broker.handle(
            mcp('task_guide', { intent: 'add clause links to the audit checklist questions' })
        )
        expect(resultBody(clauseLinks).content[0].text).toContain(AUDIT_PROGRAM_GUIDE)
        expect(resultBody(clauseLinks).content[0].text).toContain('clauseIds')

        const mariaCert = await broker.handle(
            mcp('task_guide', { intent: 'add a lead auditor certificate for Maria' })
        )
        expect(resultBody(mariaCert).content[0].text).toContain(AUDIT_PROGRAM_GUIDE)
        expect(resultBody(mariaCert).content[0].text).toContain('competence-records')
        expect(resultBody(mariaCert).content[0].text).toContain('impartialityReasons')

        const coverage = await broker.handle(
            mcp('task_guide', {
                intent: 'which ISO 45001 clauses has the audit programme not covered',
            })
        )
        expect(resultBody(coverage).content[0].text).toContain(AUDIT_PROGRAM_GUIDE)
        expect(resultBody(coverage).content[0].text).toContain('coverage')
        expect(resultBody(audit).content[0].text).not.toContain('Working a non-conformity')
        expect(resultBody(audit).content[0].text).not.toContain('A connection is one row')
        expect(resultBody(audit).content[0].text.length).toBeGreaterThan(AUDIT_PROGRAM_GUIDE.length)

        const finding = await broker.handle(
            mcp('task_guide', { intent: 'Log a non-conformity and run the five whys.' })
        )
        expect(resultBody(finding).content[0].text).toContain(NON_CONFORMITY_GUIDE)
        expect(resultBody(finding).content[0].text).not.toContain('Creating an audit program')

        const slack = await broker.handle(mcp('task_guide', { intent: 'Connect Slack.' }))
        expect(resultBody(slack).content[0].text).toContain(INTEGRATIONS_GUIDE)
        expect(resultBody(slack).content[0].text).not.toContain('Creating an audit program')

        const consultation = await broker.handle(
            mcp('task_guide', { intent: 'Show the worker participation report for consultations.' })
        )
        expect(resultBody(consultation).content[0].text).toContain(CONSULTATION_GUIDE)

        const org = await broker.handle(
            mcp('task_guide', { intent: 'set up our sites and job roles' })
        )
        expect(resultBody(org).content[0].text).toContain(ORGANIZATION_SETUP_GUIDE)

        const legal = await broker.handle(
            mcp('task_guide', { intent: 'Maintain our legal register and OHSA requirements' })
        )
        expect(resultBody(legal).content[0].text).toContain(LEGAL_REGISTER_GUIDE)

        const contextRegister = await broker.handle(
            mcp('task_guide', { intent: 'maintain the context register and climate change determination' })
        )
        expect(resultBody(contextRegister).content[0].text).toContain(CONTEXT_REGISTER_GUIDE)

        const csvImport = await broker.handle(
            mcp('task_guide', { intent: 'import people from csv' })
        )
        expect(resultBody(csvImport).content[0].text).toContain(IMPORT_GUIDE)
        expect(resultBody(csvImport).content[0].text).not.toContain('Creating an audit program')

        const crosswalk = await broker.handle(
            mcp('task_guide', { intent: 'map the COR questions to ISO 45001 clauses' })
        )
        expect(resultBody(crosswalk).content[0].text).toContain(STANDARD_TRANSITION_GUIDE)
        expect(resultBody(crosswalk).content[0].text).not.toContain(AUDIT_PROGRAM_GUIDE)

        const binder = await broker.handle(
            mcp('task_guide', { intent: 'show me the clauses with no evidence in the last year' })
        )
        expect(resultBody(binder).content[0].text).toContain(EVIDENCE_BINDER_GUIDE)
        expect(resultBody(binder).content[0].text).not.toContain(AUDIT_PROGRAM_GUIDE)
        expect(resultBody(binder).content[0].text).not.toContain(STANDARD_TRANSITION_GUIDE)

        const both = await broker.handle(
            mcp('task_guide', { intent: 'Create the audit program and a non-conformity.' })
        )
        expect(resultBody(both).content[0].text).toContain(AUDIT_PROGRAM_GUIDE)
        expect(resultBody(both).content[0].text).toContain(NON_CONFORMITY_GUIDE)
        expect(resultBody(both).content[0].text).not.toContain('A connection is one row')

        const clauses = await broker.handle(
            mcp('task_guide', { intent: 'suggest clauses for this record' })
        )
        expect(resultBody(clauses).content[0].text).toContain(CLAUSE_SUGGESTION_GUIDE)

        const cor = await broker.handle(
            mcp('task_guide', { intent: 'which COR questions does this inspection prove' })
        )
        expect(resultBody(cor).content[0].text).toContain(CLAUSE_SUGGESTION_GUIDE)

        expect(procedureForIntent('change my password')).toBe(NO_PROCEDURE)
        const concern = await broker.handle(
            mcp('task_guide', { intent: 'I want to raise a concern anonymously.' })
        )
        expect(resultBody(concern).content[0].text).toContain(WORKER_CONCERNS_GUIDE)
        expect(resultBody(concern).content[0].text).not.toContain('Creating an audit program')

        const gapGuide = await broker.handle(
            mcp('task_guide', { intent: 'Start a gap assessment against ISO 45001.' }),
        )
        expect(resultBody(gapGuide).content[0].text).toContain(GAP_ASSESSMENT_GUIDE)

        const readiness = await broker.handle(
            mcp('task_guide', { intent: 'run a readiness scan on our OH&S manual' }),
        )
        expect(resultBody(readiness).content[0].text).toContain(READINESS_SCAN_GUIDE)

        const missing = await broker.handle(mcp('task_guide', {}))
        expect(resultBody(missing).isError).toBe(true)
        expect(resultBody(missing).content[0].text).toBe('intent is required.')

        const page = await waiting
        expect(page.status).toBe(200)
        expect(page.body).toMatchObject({ idle: true })
        expect(page.body).not.toHaveProperty('call')
    })

    it('returns LEGAL_REGISTER_GUIDE for legal register intents', () => {
        expect(procedureForIntent('legal register')).toContain(LEGAL_REGISTER_GUIDE)
        expect(procedureForIntent('ohsa compliance obligations')).toContain(
            LEGAL_REGISTER_GUIDE
        )
    })

    it('returns DOCUMENT_REVIEW_GUIDE for periodic document review intents', () => {
        const intent = 'record the annual review of the harassment policy'
        expect(procedureForIntent(intent)).toContain(DOCUMENT_REVIEW_GUIDE)
        expect(procedureForIntent(intent)).not.toContain(LEGAL_REGISTER_GUIDE)
    })

    it('refuses submit_form without asking the page to click', async () => {
        const broker = new AgentHelperBroker('secret', { waitMs: 30 })
        const waiting = broker.handle(request({ path: '/__agent-helper/wait', body: {} }))
        const submitted = await broker.handle(mcp('submit_form', { button: 'Save' }))
        expect(resultBody(submitted).isError).toBe(true)
        expect(resultBody(submitted).content[0].text).toBe(SUBMIT_FORM_REFUSAL)

        const page = await waiting
        expect(page.status).toBe(200)
        expect(page.body).toMatchObject({ idle: true })
        expect(page.body).not.toHaveProperty('call')
    })

    it('gives the open tab a way to hand the agent the API and the browser token', async () => {
        const broker = new AgentHelperBroker('secret', { waitMs: 1000, callMs: 1000 })
        const turnedOff = await broker.handle(mcp('api_access'))
        expect(resultBody(turnedOff).content[0].text).toBe(HELPER_OFF_MESSAGE)
        expect(resultBody(turnedOff).content[0].text).not.toContain('Bearer')

        const waiting = broker.handle(request({ path: '/__agent-helper/wait', body: {} }))
        const calling = broker.handle(mcp('api_access'))
        const page = await waiting
        const call = (page.body as { pageId: string; call: { id: string; name: string } }).call
        expect(call.name).toBe('api_access')
        await broker.handle(
            request({
                path: '/__agent-helper/result',
                body: {
                    pageId: (page.body as { pageId: string }).pageId,
                    id: call.id,
                    ok: true,
                    result: {
                        openApiUrl: 'http://127.0.0.1:3012/docs-json',
                        authorization: 'Bearer browser-token'
                    }
                }
            })
        )
        expect(resultBody(await calling).structuredContent).toEqual({
            openApiUrl: 'http://127.0.0.1:3012/docs-json',
            authorization: 'Bearer browser-token'
        })
    })

    it('fills fields only while the dashboard tab is listening', async () => {
        const broker = new AgentHelperBroker('secret', { waitMs: 1000, callMs: 1000 })
        const turnedOff = await broker.handle(mcp('set_fields', { fields: { Title: 'Policy' } }))
        expect(resultBody(turnedOff).content[0].text).toBe(HELPER_OFF_MESSAGE)

        const waiting = broker.handle(request({ path: '/__agent-helper/wait', body: {} }))
        const calling = broker.handle(mcp('set_fields', { fields: { Title: 'Policy' } }))
        const page = await waiting
        const call = (page.body as { call: { id: string; name: string } }).call
        expect(call.name).toBe('set_fields')
        await broker.handle(
            request({
                path: '/__agent-helper/result',
                body: { pageId: (page.body as { pageId: string }).pageId, id: call.id, ok: true, result: { set: ['Title'] } }
            })
        )
        const filled = await calling
        expect(resultBody(filled).isError).toBe(false)
        expect(resultBody(filled).structuredContent).toEqual({ set: ['Title'] })
    })

    it('lets a new dashboard tab take over from another open tab', async () => {
        const broker = new AgentHelperBroker('secret', { waitMs: 40 })
        const controller = new AbortController()
        const first = broker.handle(
            request({ path: '/__agent-helper/wait', body: {}, signal: controller.signal })
        )
        const second = await broker.handle(request({ path: '/__agent-helper/wait', body: {} }))
        expect(second.status).toBe(200)
        expect((second.body as { pageId: string }).pageId).toBeTruthy()
        expect((second.body as { pageId: string }).pageId).not.toBe((await first).body)
        controller.abort()
        expect((await first).status).toBe(499)

        const foreign = await broker.handle(request({ host: 'evil.example', site: undefined, origin: undefined }))
        expect(foreign.status).toBe(403)
        const missingToken = await broker.handle(request({ query: new URLSearchParams(), site: undefined, origin: undefined }))
        expect(missingToken.status).toBe(401)
        const browser = await broker.handle(
            request({
                site: 'cross-site',
                origin: 'http://evil.example',
                body: { jsonrpc: '2.0', id: 1, method: 'initialize' }
            })
        )
        expect(browser.status).toBe(403)
    })

    it('answers the streamable HTTP event-stream GET with method not allowed', async () => {
        const broker = new AgentHelperBroker('secret')
        const stream = await broker.handle(
            request({ method: 'GET', site: undefined, origin: undefined, body: null })
        )
        expect(stream.status).toBe(405)

        const browser = await broker.handle(
            request({
                method: 'GET',
                site: 'cross-site',
                origin: 'http://evil.example',
                body: null
            })
        )
        expect(browser.status).toBe(403)
    })

    it('lets a new tab take over after the first tab goes quiet', async () => {
        const broker = new AgentHelperBroker('secret', { waitMs: 15, staleMs: 20 })
        const first = await broker.handle(request({ path: '/__agent-helper/wait', body: {} }))
        const firstId = (first.body as { pageId: string }).pageId
        await new Promise((resolve) => setTimeout(resolve, 40))
        const second = await broker.handle(request({ path: '/__agent-helper/wait', body: {} }))
        expect((second.body as { pageId: string }).pageId).not.toBe(firstId)
    })

    it('gives the dashboard tab the MCP URL and withholds it from other clients', async () => {
        const broker = new AgentHelperBroker('secret')
        const hidden = await broker.handle(
            request({ method: 'GET', path: '/__agent-helper/session', site: undefined, origin: undefined, query: new URLSearchParams() })
        )
        expect(hidden.status).toBe(403)

        const session = await broker.handle(
            request({ method: 'GET', path: '/__agent-helper/session', query: new URLSearchParams() })
        )
        expect(session.status).toBe(200)
        expect(session.body).toMatchObject({
            token: 'secret',
            mcpUrl: 'http://127.0.0.1:3003/__agent-helper/mcp?token=secret'
        })
    })

    it('accepts the public API host for a signed-in account session', async () => {
        const broker = new AgentHelperBroker('secret', { access: 'account', waitMs: 1000, callMs: 1000 })
        const refused = await broker.handle(
            request({
                host: 'api.example.com',
                origin: 'https://dashboard.example.com',
                site: 'cross-site',
                query: new URLSearchParams()
            })
        )
        expect(refused.status).toBe(401)

        const waiting = broker.handle(
            request({
                host: 'api.example.com',
                origin: 'https://dashboard.example.com',
                site: 'cross-site',
                path: '/__agent-helper/wait',
                body: {}
            })
        )
        const calling = broker.handle(
            request({
                host: 'api.example.com',
                origin: undefined,
                site: undefined,
                body: {
                    jsonrpc: '2.0',
                    id: 1,
                    method: 'tools/call',
                    params: { name: 'list_pages', arguments: {} }
                }
            })
        )
        const page = await waiting
        const call = (page.body as { pageId: string; call: { id: string; name: string } }).call
        expect(call.name).toBe('list_pages')
        await broker.handle(
            request({
                host: 'api.example.com',
                origin: 'https://dashboard.example.com',
                site: 'cross-site',
                path: '/__agent-helper/result',
                body: {
                    pageId: (page.body as { pageId: string }).pageId,
                    id: call.id,
                    ok: true,
                    result: { pages: [] }
                }
            })
        )
        expect(resultBody(await calling).isError).toBe(false)
    })
})
