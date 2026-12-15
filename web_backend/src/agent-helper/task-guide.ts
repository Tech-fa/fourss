import { AUDIT_PROGRAM_GUIDE } from './audit-program'
import { INTEGRATIONS_GUIDE } from './integrations'
import { NON_CONFORMITY_GUIDE } from './non-conformity'
import { PSYCHOSOCIAL_SURVEY_GUIDE } from './psychosocial-survey'
import { CONSULTATION_GUIDE } from './consultation'
import { ACTIONS_GUIDE } from './actions'
import { ORGANIZATION_SETUP_GUIDE } from './organization'
import { STANDARDS_LIBRARY_GUIDE } from './standards-library'
import { IMPORT_GUIDE } from './imports'
import { EVIDENCE_LINKS_GUIDE } from './evidence-links'
import { CLAUSE_SUGGESTION_GUIDE } from './clause-suggestions'
import { WORKER_CONCERNS_GUIDE } from './worker-concerns'
import { LEGAL_REGISTER_GUIDE } from './legal-register'
import { EVIDENCE_BINDER_GUIDE } from './evidence-binder'
import { CONTEXT_REGISTER_GUIDE } from './context-register'
import { STANDARD_TRANSITION_GUIDE } from './standard-transition'
import { GAP_ASSESSMENT_GUIDE } from './gap-assessment'
import { RISK_ASSESSMENT_GUIDE } from './risk-assessment'
import { OHS_MEETING_GUIDE } from './ohs-meetings'
import { READINESS_SCAN_GUIDE } from './readiness-scan'
import { DOCUMENT_REVIEW_GUIDE } from './document-review'

/**
 * Procedures the agent loads only after the user's request matches.
 * Standing instructions name this lookup. They do not include these guides.
 */

export const NO_PROCEDURE =
    'No procedure for this request. Do what the user asked with the page tools. Do not add another task.'

type Procedure = {
    guide: string
    matches: (intent: string) => boolean
}

const procedures: Procedure[] = [
    {
        guide: AUDIT_PROGRAM_GUIDE,
        matches: (intent) =>
            /audit program(?:me)?s?/.test(intent) ||
            /audit instances?/.test(intent) ||
            /schedule entr(?:y|ies)/.test(intent) ||
            /audit checklists?/.test(intent) ||
            /checklist definitions?/.test(intent) ||
            /clause links?/.test(intent) ||
            /add clause/.test(intent) ||
            /audit personnel/.test(intent) ||
            /auditor competence/.test(intent) ||
            /competence records?/.test(intent) ||
            /lead auditor certificate/.test(intent) ||
            /auditor certificate/.test(intent) ||
            /impartiality/.test(intent) ||
            /audit roles?/.test(intent) ||
            /audit types?/.test(intent) ||
            /internal audits?/.test(intent) ||
            /unplanned audits?/.test(intent) ||
            /planned audits?/.test(intent) ||
            /\b(?:create|build|make|draft|schedule|plan|add|start|write|run|set up|setup)(?:\s+\S+){0,6}\s+audits?(?!\s+trail|\s+log)/.test(
                intent
            ) ||
            /issue(?:\s+\S+){0,8}\s+audit reports?/.test(intent) ||
            /audit reports?/.test(intent) ||
            (/audit program(?:me)?/.test(intent) &&
                /not covered/.test(intent)) ||
            /which ISO 45001 clauses/.test(intent)
    },
    {
        guide: NON_CONFORMITY_GUIDE,
        matches: (intent) =>
            /non[- ]?conform(?:ity|ities|ance)/.test(intent) ||
            /corrective actions?/.test(intent) ||
            /root[- ]cause/.test(intent) ||
            /five whys?/.test(intent) ||
            /\b5 whys?/.test(intent) ||
            /\bcapa\b/.test(intent)
    },
    {
        guide: PSYCHOSOCIAL_SURVEY_GUIDE,
        matches: (intent) =>
            /psychosocial/.test(intent) ||
            /well[- ]being/.test(intent) ||
            /run a psychosocial survey/.test(intent)
    },
    {
        guide: ACTIONS_GUIDE,
        matches: (intent) =>
            /add an action to this incident/.test(intent) ||
            (/immediate actions?/.test(intent) &&
                /(raise|add|create)/.test(intent)) ||
            /hand over for verification/.test(intent) ||
            /verify an action/.test(intent)
    },
    {
        guide: CONSULTATION_GUIDE,
        matches: (intent) =>
            /\bconsultation\b/.test(intent) ||
            /worker participation/.test(intent) ||
            /consulted workers/.test(intent) ||
            /participation report/.test(intent)
    },
    {
        guide: INTEGRATIONS_GUIDE,
        matches: (intent) =>
            /integrations?/.test(intent) ||
            /\bslack\b/.test(intent) ||
            /\bwebhook\b/.test(intent) ||
            /\boauth\b/.test(intent) ||
            /third[- ]party/.test(intent) ||
            /\bconnect(?:\s+\S+){0,4}\s+(?:slack|jira|teams|github|system|account|api)\b/.test(intent)
    },
    {
        guide: ORGANIZATION_SETUP_GUIDE,
        matches: (intent) =>
            /set up our sites and job roles/.test(intent) ||
            (/(?:set up|setup).{0,40}sites?/.test(intent) && /job roles?/.test(intent)) ||
            /organizational?\s+(?:profile|structure)/.test(intent)
    },
    {
        guide: IMPORT_GUIDE,
        matches: (intent) =>
            /\/admin\/imports/.test(intent) ||
            /import people from csv/.test(intent) ||
            /import(?:\s+\S+){0,6}\s+(?:people|sites|job\s*roles|site\s*areas)/.test(intent) ||
            /bulk import(?:\s+\S+){0,4}\s+(?:people|sites)/.test(intent)
    },
    {
        guide: STANDARDS_LIBRARY_GUIDE,
        matches: (intent) =>
            /standards?\s+library/.test(intent) ||
            /import(?:\s+\S+){0,4}\s+standard/.test(intent) ||
            /clause\s+tree/.test(intent) ||
            /not\s+applicable/.test(intent) ||
            /licensed\s+text/.test(intent) ||
            /standard_library/.test(intent)
    },
    {
        guide: EVIDENCE_BINDER_GUIDE,
        matches: (intent) =>
            /evidence\s+binder/.test(intent) ||
            /evidence\s+for\s+clause/.test(intent) ||
            /stale\s+clauses?/.test(intent) ||
            /candidate\s+evidence/.test(intent) ||
            /no\s+evidence\s+in\s+the\s+last\s+(?:year|12\s+months?)/.test(intent) ||
            /clauses?\s+with\s+no\s+evidence/.test(intent)
    },
    {
        guide: EVIDENCE_LINKS_GUIDE,
        matches: (intent) =>
            (/evidence\s+links?/.test(intent) ||
                /clause\s+links?/.test(intent) ||
                /file(?:\s+\S+){0,4}\s+against\s+clauses?/.test(intent) ||
                /evidence\s+rules?/.test(intent) ||
                /mapping\s+rules?/.test(intent)) &&
            !/suggest/.test(intent) &&
            !/which\s+cor\s+questions?/.test(intent)
    },
    {
        guide: CLAUSE_SUGGESTION_GUIDE,
        matches: (intent) =>
            (/suggest\s+clauses?\s+for\s+this\s+record/.test(intent) ||
                /which\s+cor\s+questions?/.test(intent) ||
                (/suggest/.test(intent) && /clauses?/.test(intent))) &&
            !/evidence\s+binder/.test(intent) &&
            !/stale\s+clauses?/.test(intent)
    },
    {
        guide: CONTEXT_REGISTER_GUIDE,
        matches: (intent) =>
            /context(?:\s+of\s+the)?\s+organization/.test(intent) ||
            /context\s+register/.test(intent) ||
            /interested\s+part(?:y|ies)/.test(intent) ||
            /climate\s+change\s+determination/.test(intent) ||
            /oh&s\s+scope/.test(intent) ||
            /organization\s+profile/.test(intent)
    },
    {
        guide: STANDARD_TRANSITION_GUIDE,
        matches: (intent) =>
            /crosswalk/.test(intent) ||
            /transition/.test(intent) ||
            /new version of the standard/.test(intent) ||
            /cor equivalency/.test(intent) ||
            /map the cor questions to iso 45001 clauses/.test(intent)
    },
    {
        guide: READINESS_SCAN_GUIDE,
        matches: (intent) =>
            /readiness scan/.test(intent) ||
            /scan our manual/.test(intent) ||
            (/draft/.test(intent) && /gap assessment/.test(intent)) ||
            (/gap analysis/.test(intent) && /documents?/.test(intent))
    },
    {
        guide: GAP_ASSESSMENT_GUIDE,
        matches: (intent) =>
            (/gap assessments?/.test(intent) ||
                /iso 45001 gap/.test(intent) ||
                /\/check\/gap-assessments/.test(intent)) &&
            !/readiness scan/.test(intent) &&
            !(/gap analysis/.test(intent) && /documents?/.test(intent))
    },
    {
        guide: RISK_ASSESSMENT_GUIDE,
        matches: (intent) =>
            /risk assessment/.test(intent) ||
            /hazard assessment/.test(intent) ||
            /risk register/.test(intent) ||
            /hazard identification/.test(intent)
    },
    {
        guide: DOCUMENT_REVIEW_GUIDE,
        matches: (intent) =>
            /periodic review/.test(intent) ||
            /document review/.test(intent) ||
            /review the policy/.test(intent) ||
            /record the annual review/.test(intent) ||
            (/annual review/.test(intent) &&
                /(policy|policies|document|harassment|ohs)/.test(intent)),
    },
    {
        guide: LEGAL_REGISTER_GUIDE,
        matches: (intent) =>
            /legal register/.test(intent) ||
            /legal requirements?/.test(intent) ||
            /legislation/.test(intent) ||
            /regulations?/.test(intent) ||
            /\bohsa\b/.test(intent) ||
            /instruments?/.test(intent) ||
            /compliance obligations?/.test(intent) ||
            /ontario starter pack/.test(intent) ||
            /starter pack/.test(intent) ||
            /pack review/.test(intent)
    },
    {
        guide: WORKER_CONCERNS_GUIDE,
        matches: (intent) =>
            /suggestions?/.test(intent) ||
            /concerns?/.test(intent) ||
            /raise a concern/.test(intent) ||
            /anonymous report/.test(intent)
    },
    {
        guide: OHS_MEETING_GUIDE,
        matches: (intent) =>
            /annual safety meeting/.test(intent) ||
            /all-employee meeting/.test(intent) ||
            /annual oh&s meeting/.test(intent)
    }
]

export function procedureForIntent(intent: string): string {
    const text = intent.toLowerCase().replace(/\s+/g, ' ').trim()
    const matched = procedures.filter((procedure) => procedure.matches(text))
    if (!matched.length) return NO_PROCEDURE
    const lead = matched.length === 1 ? 'Follow only the procedure below.' : 'Follow only the procedures below.'
    return [lead, ...matched.map((procedure) => procedure.guide)].join('\n\n')
}
