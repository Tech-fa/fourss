export const STANDARDS_LIBRARY_PATH = '/plan/standards/library'

export const versionClausesPath = (versionId: string) =>
    `${STANDARDS_LIBRARY_PATH}/${encodeURIComponent(versionId)}`

export const standardsRoutes = [
    {
        path: STANDARDS_LIBRARY_PATH,
        name: 'Standards Library',
        component: () => import('./library.vue'),
        meta: {
            subject: 'standards',
            actions: ['read'],
            purpose: 'List standards and versions in the library.'
        }
    },
    {
        path: `${STANDARDS_LIBRARY_PATH}/:versionId`,
        name: 'Standard Version Clauses',
        component: () => import('./version-clauses.vue'),
        meta: {
            subject: 'standards',
            actions: ['read'],
            purpose: 'Browse the clause tree for one standard version.'
        }
    },
    {
        path: '/plan/standards',
        name: 'Standards',
        component: () => import('./main.vue'),
        meta: {
            subject: 'standards',
            actions: ['read'],
            purpose: 'List standard implementations.'
        }
    },
    {
        path: '/plan/standards/add',
        name: 'Add Standard Implementation',
        component: () => import('./add-implementation.vue'),
        meta: {
            subject: 'standards',
            actions: ['create'],
            purpose: 'Start a standard implementation.'
        }
    },
    {
        path: '/plan/standards/:id',
        name: 'View Standard Implementation',
        component: () => import('./view-implementation.vue'),
        meta: {
            subject: 'standards',
            actions: ['read'],
            purpose: 'Read a standard implementation and its documents.'
        }
    },
    {
        path: '/plan/standards/crosswalks',
        name: 'Standards Crosswalks',
        component: () => import('./crosswalk-editor.vue'),
        meta: {
            subject: 'standard_crosswalks',
            actions: ['read', 'update'],
            purpose: 'Map clauses between COR, ISO 45001, and other standard versions.'
        }
    },
    {
        path: '/plan/standards/transitions',
        name: 'Standards Transitions',
        component: () => import('./transition-report.vue'),
        meta: {
            subject: 'standard_crosswalks',
            actions: ['read'],
            purpose: 'Compare two versions of a standard and export a transition report.'
        }
    },
    {
        path: '/plan/standards/transitions/:id',
        name: 'Standards Transition Plan',
        component: () => import('./transition-plan.vue'),
        meta: {
            subject: 'standard_crosswalks',
            actions: ['read', 'update'],
            purpose: 'Remap or dismiss clause references while moving to a new standard version.'
        }
    },
    {
        path: '/plan/standards/cor-equivalency',
        name: 'COR Equivalency',
        component: () => import('./cor-equivalency.vue'),
        meta: {
            subject: 'standard_crosswalks',
            actions: ['read', 'update'],
            purpose: 'Track ISO 45001 certificate and CB audit report for COR equivalency.'
        }
    }
]

export const SHARED_STANDARD_LIST = 'SharedStandardList'
export const SHARED_STANDARD_DOCUMENT = 'SharedStandardDocument'

export const sharedStandardsRoutes = [
    {
        path: '/share/standards/document/:code',
        name: SHARED_STANDARD_DOCUMENT,
        component: () => import('./shared-document.vue'),
        meta: { purpose: 'Open a shared standard document with its share code.' }
    },
    {
        path: '/share/standards/:code',
        name: SHARED_STANDARD_LIST,
        component: () => import('./shared-implementation.vue'),
        meta: { purpose: 'Open a shared standard implementation with its share code.' }
    }
]