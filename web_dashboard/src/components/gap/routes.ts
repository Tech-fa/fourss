import GapMain from './main.vue'
import AddGapAssessment from './add-gap-assessment.vue'
import ViewGapAssessment from './view-gap-assessment.vue'
import GapTemplates from './gap-templates.vue'
import GapTemplateEditor from './gap-template-editor.vue'
import GapScales from './gap-scales.vue'
import { readinessScanRoutes } from '@/components/ai/readiness-scan/routes'

export const GAP_LIST_PATH = '/check/gap-assessments'

export const gapRoutes = [
    {
        name: 'Gap assessments',
        path: GAP_LIST_PATH,
        meta: {
            subject: 'gap_assessments',
            actions: ['read'],
            purpose: 'List gap assessments against a standard version and open one to score items.',
        },
        component: GapMain,
    },
    {
        name: 'Add gap assessment',
        path: '/check/gap-assessments/add',
        meta: {
            subject: 'gap_assessments',
            actions: ['create'],
            purpose: 'Start a gap assessment from a published template. The user saves the assessment.',
        },
        component: AddGapAssessment,
    },
    {
        name: 'View gap assessment',
        path: '/check/gap-assessments/:id',
        meta: {
            subject: 'gap_assessments',
            actions: ['read'],
            purpose: 'Score gap items, attach evidence and interviewees, then complete the assessment.',
        },
        component: ViewGapAssessment,
    },
    {
        name: 'Gap templates',
        path: '/check/gap-assessments/templates',
        meta: {
            subject: 'gap_templates',
            actions: ['read'],
            purpose: 'List gap assessment templates and open the editor or copy the built-in ISO template.',
        },
        component: GapTemplates,
    },
    {
        name: 'Gap template editor',
        path: '/check/gap-assessments/templates/:id',
        meta: {
            subject: 'gap_templates',
            actions: ['update'],
            purpose: 'Edit draft template questions, scale and publishing status.',
        },
        component: GapTemplateEditor,
    },
    {
        name: 'Gap scales',
        path: '/check/gap-assessments/scales',
        meta: {
            subject: 'gap_templates',
            actions: ['read'],
            purpose: 'View conformity and maturity scales and manage custom scoring scales.',
        },
        component: GapScales,
    },
    ...readinessScanRoutes,
]