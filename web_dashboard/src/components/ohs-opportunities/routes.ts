export const OHS_OPPORTUNITIES_PATH = '/plan/ohs-opportunities'

export const ohsOpportunitiesRoutes = [
    {
        path: OHS_OPPORTUNITIES_PATH,
        name: 'OH&S Opportunities',
        component: () => import('./main.vue'),
        meta: {
            subject: 'ohs_opportunities',
            actions: ['read'],
            purpose: 'List OH&S improvement opportunities with benefit, owner, status and filters.',
        },
    },
    {
        path: `${OHS_OPPORTUNITIES_PATH}/new`,
        name: 'New OH&S Opportunity',
        component: () => import('./opportunity-form.vue'),
        meta: {
            subject: 'ohs_opportunities',
            actions: ['create'],
            purpose: 'Record a new OH&S opportunity with expected benefit and owner.',
        },
    },
    {
        path: `${OHS_OPPORTUNITIES_PATH}/:id/edit`,
        name: 'Edit OH&S Opportunity',
        component: () => import('./opportunity-form.vue'),
        meta: {
            subject: 'ohs_opportunities',
            actions: ['update'],
            purpose: 'Update an OH&S opportunity record.',
        },
    },
    {
        path: `${OHS_OPPORTUNITIES_PATH}/:id`,
        name: 'View OH&S Opportunity',
        component: () => import('./opportunity-detail.vue'),
        meta: {
            subject: 'ohs_opportunities',
            actions: ['read'],
            purpose: 'View an OH&S opportunity, manage actions, clauses and status.',
        },
    },
]