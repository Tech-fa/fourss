import { AUDIT_PROGRAM_GUIDE } from './audit-program'
import { INTEGRATIONS_GUIDE } from './integrations'
import { NON_CONFORMITY_GUIDE } from './non-conformity'
import { ACTIONS_GUIDE } from './actions'
import { ORGANIZATION_SETUP_GUIDE } from './organization'
import { STANDARDS_LIBRARY_GUIDE } from './standards-library'
import { EVIDENCE_LINKS_GUIDE } from './evidence-links'
import { CLAUSE_SUGGESTION_GUIDE } from './clause-suggestions'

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
            /audit personnel/.test(intent) ||
            /audit roles?/.test(intent) ||
            /audit types?/.test(intent) ||
            /internal audits?/.test(intent) ||
            /unplanned audits?/.test(intent) ||
            /planned audits?/.test(intent) ||
            /\b(?:create|build|make|draft|schedule|plan|add|start|write|run|set up|setup)(?:\s+\S+){0,6}\s+audits?(?!\s+trail|\s+log)/.test(
                intent
            )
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
        guide: ACTIONS_GUIDE,
        matches: (intent) =>
            /add an action to this incident/.test(intent) ||
            (/immediate actions?/.test(intent) &&
                /(raise|add|create)/.test(intent)) ||
            /hand over for verification/.test(intent) ||
            /verify an action/.test(intent)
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
            /suggest\s+clauses?\s+for\s+this\s+record/.test(intent) ||
            /which\s+cor\s+questions?/.test(intent) ||
            (/suggest/.test(intent) && /clauses?/.test(intent))
    }
]

export function procedureForIntent(intent: string): string {
    const text = intent.toLowerCase().replace(/\s+/g, ' ').trim()
    const matched = procedures.filter((procedure) => procedure.matches(text))
    if (!matched.length) return NO_PROCEDURE
    const lead = matched.length === 1 ? 'Follow only the procedure below.' : 'Follow only the procedures below.'
    return [lead, ...matched.map((procedure) => procedure.guide)].join('\n\n')
}
