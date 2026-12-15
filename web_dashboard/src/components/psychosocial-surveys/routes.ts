export const PSY_SURVEYS_LIST = '/plan/psychosocial-surveys'
export const PSY_TEMPLATES_LIST = '/plan/psychosocial-surveys/templates'
export const MY_SURVEYS_PATH = '/surveys'

export const ROUTES_WITHOUT_PERMISSION_META = new Set([
    'MyPsychosocialSurveys',
    'PsychosocialSurveyRespond',
])

export function psySurveyResultsPath(id: string) {
    return `/plan/psychosocial-surveys/${encodeURIComponent(id)}/results`
}

export function psySurveyEditPath(id: string) {
    return `/plan/psychosocial-surveys/${encodeURIComponent(id)}/edit`
}

export function psyTemplateEditPath(id: string) {
    return `/plan/psychosocial-surveys/templates/${encodeURIComponent(id)}`
}

export function psyRespondPath(id: string) {
    return `/surveys/${encodeURIComponent(id)}/respond`
}

/** @deprecated use PSY_SURVEYS_LIST */
export const PSYCHOSOCIAL_SURVEYS_LIST_PATH = PSY_SURVEYS_LIST
/** @deprecated use PSY_TEMPLATES_LIST */
export const PSYCHOSOCIAL_TEMPLATES_PATH = PSY_TEMPLATES_LIST
export const psychosocialSurveyEditPath = psySurveyEditPath
export const psychosocialSurveyResultsPath = psySurveyResultsPath
export const psychosocialTemplatePath = psyTemplateEditPath
export const psychosocialSurveyRespondPath = psyRespondPath

export const psychosocialSurveyRoutes = [
    {
        path: PSY_SURVEYS_LIST,
        name: 'PsychosocialSurveys',
        component: () => import('./main.vue'),
        meta: {
            subject: 'psychosocial_surveys',
            actions: ['read'],
            purpose: 'List psychosocial surveys, open results, and manage draft or active surveys.'
        }
    },
    {
        path: `${PSY_SURVEYS_LIST}/new`,
        name: 'PsychosocialSurveyCreate',
        component: () => import('./survey-form.vue'),
        meta: {
            subject: 'psychosocial_surveys',
            actions: ['create'],
            purpose: 'Create a draft psychosocial survey from a template with audience and dates.'
        }
    },
    {
        path: `${PSY_SURVEYS_LIST}/:id/edit`,
        name: 'PsychosocialSurveyEdit',
        component: () => import('./survey-form.vue'),
        meta: {
            subject: 'psychosocial_surveys',
            actions: ['read', 'update'],
            purpose: 'Edit a draft psychosocial survey before it is opened.'
        }
    },
    {
        path: `${PSY_SURVEYS_LIST}/:id/results`,
        name: 'PsychosocialSurveyResults',
        component: () => import('./results.vue'),
        meta: {
            subject: 'psychosocial_surveys',
            actions: ['read'],
            purpose: 'Read aggregated dimension indices by team or site; small groups stay suppressed.'
        }
    },
    {
        path: PSY_TEMPLATES_LIST,
        name: 'PsychosocialSurveyTemplates',
        component: () => import('./templates.vue'),
        meta: {
            subject: 'psychosocial_surveys',
            actions: ['read'],
            purpose: 'List psychosocial survey templates and open the editor or copy a starter template.'
        }
    },
    {
        path: `${PSY_TEMPLATES_LIST}/:id`,
        name: 'PsychosocialSurveyTemplateEdit',
        component: () => import('./template-form.vue'),
        meta: {
            subject: 'psychosocial_surveys',
            actions: ['read', 'update', 'create'],
            purpose: 'Edit template dimensions, hazard types, thresholds and questions.'
        }
    },
    {
        path: MY_SURVEYS_PATH,
        name: 'MyPsychosocialSurveys',
        component: () => import('./my-surveys.vue'),
        meta: {
            purpose: 'Open invitations to complete anonymous psychosocial surveys.'
        }
    },
    {
        path: '/surveys/:id/respond',
        name: 'PsychosocialSurveyRespond',
        component: () => import('./respond.vue'),
        meta: {
            purpose: 'Answer an anonymous psychosocial survey once on a phone-friendly layout.'
        }
    }
]