import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { API_ACCESS_DESCRIPTION } from './api-access'
import { AUDIT_PROGRAM_GUIDE } from './audit-program'
import { INTEGRATIONS_GUIDE } from './integrations'
import { ORGANIZATION_SETUP_GUIDE } from './organization'
import { CONTEXT_REGISTER_GUIDE } from './context-register'
import { STANDARD_TRANSITION_GUIDE } from './standard-transition'
import { GAP_ASSESSMENT_GUIDE } from './gap-assessment'
import { READINESS_SCAN_GUIDE } from './readiness-scan'
import { IMPORT_GUIDE } from './imports'
import { EVIDENCE_LINKS_GUIDE } from './evidence-links'
import { CLAUSE_SUGGESTION_GUIDE } from './clause-suggestions'
import { WORKER_CONCERNS_GUIDE } from './worker-concerns'
import { LEGAL_REGISTER_GUIDE } from './legal-register'
import { DOCUMENT_REVIEW_GUIDE } from './document-review'
import { EVIDENCE_BINDER_GUIDE } from './evidence-binder'
import { NON_CONFORMITY_GUIDE } from './non-conformity'
import { PSYCHOSOCIAL_SURVEY_GUIDE } from './psychosocial-survey'
import { CONSULTATION_GUIDE } from './consultation'
import {
    AGENT_SERVER_NAME,
    LEAVE_CONFIRMATION_TO_THE_USER,
    DOCUMENT_EDITOR_RULE,
    PLATFORM_CONTEXT,
    STAY_ON_PAGE_RULE,
    SUBMIT_FORM_REFUSAL,
    TASK_GUIDE_RULE,
    agentHandoff,
    helperInstructions
} from './confirmation'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')

function webBackendRoot() {
    const candidates = [
        resolve(root, 'web_backend'),
        resolve(root, 'WI-2001/web_backend'),
        resolve(root, 'fourss/web_backend'),
        resolve(root, '../WI-2001/web_backend')
    ]
    for (const dir of candidates) {
        if (existsSync(resolve(dir, 'src/agent-helper/instructions.ts'))) return dir
    }
    return resolve(root, 'web_backend')
}

describe('agent helper confirmation', () => {
    it('keeps the Fourss confirmation rules', () => {
        const instructions = helperInstructions()
        expect(instructions.startsWith(PLATFORM_CONTEXT)).toBe(true)
        expect(instructions).toContain(TASK_GUIDE_RULE)
        expect(instructions).toContain(DOCUMENT_EDITOR_RULE)
        expect(instructions).toContain(LEAVE_CONFIRMATION_TO_THE_USER)
        expect(instructions).toContain(STAY_ON_PAGE_RULE)
        expect(instructions).not.toContain(AUDIT_PROGRAM_GUIDE)
        expect(instructions).not.toContain(NON_CONFORMITY_GUIDE)
        expect(instructions).not.toContain(INTEGRATIONS_GUIDE)
        expect(instructions).toContain('call api_access')
        expect(instructions).toContain('localStorage')
        expect(instructions).not.toContain('then submit_form')

        const server = readFileSync(resolve(webBackendRoot(), 'src/agent-helper/instructions.ts'), 'utf8')
        expect(server).toContain(PLATFORM_CONTEXT)
        expect(server).toContain(TASK_GUIDE_RULE)
        expect(server).toContain(LEAVE_CONFIRMATION_TO_THE_USER)
        expect(server).not.toContain('AUDIT_PROGRAM_GUIDE')
        expect(server).toContain(STAY_ON_PAGE_RULE)
        expect(server).toContain(SUBMIT_FORM_REFUSAL)
        expect(server).toContain(API_ACCESS_DESCRIPTION)
        expect(server).toContain('call api_access')
        expect(server).toContain('select_option')
        expect(server).toContain('A multi-select adds one option each time you call it.')
        expect(instructions).toContain('A multi-select adds one option each time you call it.')
        expect(server).toContain('apply_playground')
        expect(server).toContain('It does not publish.')

        const handoff = agentHandoff('http://127.0.0.1:3003/__agent-helper/mcp?token=secret')
        expect(handoff).toContain(AGENT_SERVER_NAME)
        expect(handoff).toContain('http://127.0.0.1:3003/__agent-helper/mcp?token=secret')
        expect(handoff).toContain(PLATFORM_CONTEXT)
        expect(handoff).toContain(LEAVE_CONFIRMATION_TO_THE_USER)
        expect(handoff).toContain(STAY_ON_PAGE_RULE)
        expect(handoff).toContain('this browser tab is closed')
        expect(handoff).toContain(TASK_GUIDE_RULE)
        expect(handoff).not.toContain('then submit_form')
        expect(handoff).not.toContain(AUDIT_PROGRAM_GUIDE)
        expect(handoff).not.toContain(NON_CONFORMITY_GUIDE)
        expect(handoff).not.toContain(INTEGRATIONS_GUIDE)

        const serverGuide = readFileSync(resolve(webBackendRoot(), 'src/agent-helper/audit-program.ts'), 'utf8')
        expect(serverGuide).toContain(AUDIT_PROGRAM_GUIDE)
        expect(serverGuide).toContain('clauseIds')
        expect(serverGuide).toContain('competence-records')
        expect(serverGuide).toContain('impartialityReasons')
        expect(serverGuide).toContain('coverage')
        expect(AUDIT_PROGRAM_GUIDE).toContain('coverage')
        expect(serverGuide).toContain(AUDIT_PROGRAM_GUIDE)
        const dashboardGuide = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'audit-program.ts'),
            'utf8'
        )
        expect(dashboardGuide).toBe(serverGuide)
        const taskGuideSource = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/task-guide.ts'),
            'utf8'
        )
        expect(taskGuideSource).toContain('/add clause/')
        const serverNonConformity = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/non-conformity.ts'),
            'utf8'
        )
        expect(serverNonConformity).toContain(NON_CONFORMITY_GUIDE)
        const serverIntegrations = readFileSync(resolve(webBackendRoot(), 'src/agent-helper/integrations.ts'), 'utf8')
        expect(serverIntegrations).toContain(INTEGRATIONS_GUIDE)
        const serverPsych = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/psychosocial-survey.ts'),
            'utf8',
        )
        const dashboardPsych = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'psychosocial-survey.ts'),
            'utf8',
        )
        expect(serverPsych).toContain(PSYCHOSOCIAL_SURVEY_GUIDE)
        expect(dashboardPsych).toContain(PSYCHOSOCIAL_SURVEY_GUIDE)
        expect(serverPsych).toBe(dashboardPsych)
        const serverConsultation = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/consultation.ts'),
            'utf8'
        )
        expect(serverConsultation).toContain(CONSULTATION_GUIDE)
        const serverOrganization = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/organization.ts'),
            'utf8'
        )
        expect(serverOrganization).toContain(ORGANIZATION_SETUP_GUIDE)
        const serverImports = readFileSync(resolve(webBackendRoot(), 'src/agent-helper/imports.ts'), 'utf8')
        expect(serverImports).toContain(IMPORT_GUIDE)
        const dashboardImports = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'imports.ts'), 'utf8')
        expect(dashboardImports).toContain(IMPORT_GUIDE)
        const serverEvidence = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/evidence-links.ts'),
            'utf8'
        )
        expect(serverEvidence).toContain(EVIDENCE_LINKS_GUIDE)

        const serverClause = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/clause-suggestions.ts'),
            'utf8'
        )
        expect(serverClause).toContain(CLAUSE_SUGGESTION_GUIDE)
    })
})

describe('clause suggestion task guide', () => {
    it('matches backend clause-suggestions guide text', () => {
        const serverClause = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/clause-suggestions.ts'),
            'utf8'
        )
        expect(serverClause).toContain(CLAUSE_SUGGESTION_GUIDE)
    })

    it('routes suggest-clause intents to the clause suggestion guide', () => {
        const guideSource = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/task-guide.ts'),
            'utf8'
        )
        expect(guideSource).toContain('CLAUSE_SUGGESTION_GUIDE')
        expect(guideSource).toContain('DOCUMENT_REVIEW_GUIDE')
        expect(guideSource).toContain('record the annual review')
        expect(guideSource).toContain('suggest\\s+clauses?\\s+for\\s+this\\s+record')
        expect(guideSource).toContain('which\\s+cor\\s+questions?')
        const serverConcerns = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/worker-concerns.ts'),
            'utf8'
        )
        expect(serverConcerns).toContain(WORKER_CONCERNS_GUIDE)
        const serverLegal = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/legal-register.ts'),
            'utf8'
        )
        const dashboardLegal = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'legal-register.ts'),
            'utf8'
        )
        expect(serverLegal).toContain(LEGAL_REGISTER_GUIDE)
        expect(dashboardLegal).toContain(LEGAL_REGISTER_GUIDE)
        expect(serverLegal).toBe(dashboardLegal)
        const serverDocumentReview = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/document-review.ts'),
            'utf8',
        )
        const dashboardDocumentReview = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'document-review.ts'),
            'utf8',
        )
        expect(serverDocumentReview).toContain(DOCUMENT_REVIEW_GUIDE)
        expect(dashboardDocumentReview).toBe(serverDocumentReview)
        const serverBinder = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/evidence-binder.ts'),
            'utf8'
        )
        expect(serverBinder).toContain(EVIDENCE_BINDER_GUIDE)
        const dashboardBinder = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'evidence-binder.ts'),
            'utf8'
        )
        expect(dashboardBinder).toBe(serverBinder)
        const serverContext = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/context-register.ts'),
            'utf8'
        )
        expect(serverContext).toContain(CONTEXT_REGISTER_GUIDE)
        const dashboardContext = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'context-register.ts'),
            'utf8'
        )
        expect(dashboardContext).toContain(CONTEXT_REGISTER_GUIDE)
        const serverTransition = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/standard-transition.ts'),
            'utf8'
        )
        expect(serverTransition).toContain(STANDARD_TRANSITION_GUIDE)
        const dashboardTransition = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'standard-transition.ts'),
            'utf8'
        )
        expect(dashboardTransition).toBe(serverTransition)

        const serverGap = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/gap-assessment.ts'),
            'utf8',
        )
        expect(serverGap).toContain(GAP_ASSESSMENT_GUIDE)
        const dashboardGap = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'gap-assessment.ts'),
            'utf8',
        )
        expect(dashboardGap).toBe(serverGap)

        const serverReadiness = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/readiness-scan.ts'),
            'utf8',
        )
        expect(serverReadiness).toContain(READINESS_SCAN_GUIDE)
        const dashboardReadiness = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'readiness-scan.ts'),
            'utf8',
        )
        expect(dashboardReadiness).toBe(serverReadiness)

        const serverMeetings = readFileSync(
            resolve(webBackendRoot(), 'src/agent-helper/ohs-meetings.ts'),
            'utf8',
        )
        const dashboardMeetings = readFileSync(
            resolve(dirname(fileURLToPath(import.meta.url)), 'ohs-meetings.ts'),
            'utf8',
        )
        expect(dashboardMeetings).toBe(serverMeetings)
    })
})