export const LEGAL_REGISTER_PATH = '/plan/legal-register'
export const LEGAL_INSTRUMENTS_PATH = '/plan/legal-register/instruments'
export const LEGAL_SETTINGS_PATH = '/plan/legal-register/settings'

export const legalRegisterRoutes = [
    {
        path: LEGAL_SETTINGS_PATH,
        name: 'Legal Register Settings',
        component: () => import('./settings.vue'),
        meta: {
            subjects: ['legal_topics', 'legal_packs'],
            actions: ['read'],
            purpose: 'Maintain legal topics and load Ontario starter packs.',
        },
    },
    {
        path: '/plan/legal-register/pack-review',
        name: 'Legal Pack Review',
        component: () => import('./pack-review.vue'),
        meta: {
            subject: 'legal_requirements',
            actions: ['accept'],
            purpose: 'Review pending Ontario pack rows and accept or reject each one.',
        },
    },
    {
        path: '/plan/legal-register/instruments/add',
        name: 'Add Legal Instrument',
        component: () => import('./instrument-form.vue'),
        meta: {
            subject: 'legal_instruments',
            actions: ['create'],
            purpose: 'Create a legal instrument (source of obligations).',
        },
    },
    {
        path: '/plan/legal-register/instruments/:id/edit',
        name: 'Edit Legal Instrument',
        component: () => import('./instrument-form.vue'),
        meta: {
            subject: 'legal_instruments',
            actions: ['update'],
            purpose: 'Update a legal instrument.',
        },
    },
    {
        path: '/plan/legal-register/instruments/:id',
        name: 'View Legal Instrument',
        component: () => import('./instrument-detail.vue'),
        meta: {
            subject: 'legal_instruments',
            actions: ['read'],
            purpose: 'Read a legal instrument and its requirements.',
        },
    },
    {
        path: LEGAL_INSTRUMENTS_PATH,
        name: 'Legal Instruments',
        component: () => import('./instruments-list.vue'),
        meta: {
            subject: 'legal_instruments',
            actions: ['read'],
            purpose: 'List legal instruments in the organization.',
        },
    },
    {
        path: '/plan/legal-register/requirements/add',
        name: 'Add Legal Requirement',
        component: () => import('./requirement-form.vue'),
        meta: {
            subject: 'legal_requirements',
            actions: ['create'],
            purpose: 'Create a legal requirement under an instrument.',
        },
    },
    {
        path: '/plan/legal-register/requirements/:id/edit',
        name: 'Edit Legal Requirement',
        component: () => import('./requirement-form.vue'),
        meta: {
            subject: 'legal_requirements',
            actions: ['update'],
            purpose: 'Update a legal requirement.',
        },
    },
    {
        path: '/plan/legal-register/requirements/:id',
        name: 'View Legal Requirement',
        component: () => import('./requirement-detail.vue'),
        meta: {
            subject: 'legal_requirements',
            actions: ['read'],
            purpose: 'Read a legal requirement, links, clauses, and history.',
        },
    },
    {
        path: LEGAL_REGISTER_PATH,
        name: 'Legal Register',
        component: () => import('./register.vue'),
        meta: {
            subject: 'legal_requirements',
            actions: ['read'],
            purpose: 'Browse legal requirements grouped by instrument with filters.',
        },
    },
]