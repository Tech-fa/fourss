export const CONTRACTORS_PATH = '/operations/contractors'

export const contractorsRoutes = [
    {
        path: CONTRACTORS_PATH,
        name: 'Contractors',
        component: () => import('./main.vue'),
        meta: {
            subject: 'contractors',
            actions: ['read'],
            purpose: 'List contractor companies with certificate status and prequalification filters.',
        },
    },
    {
        path: `${CONTRACTORS_PATH}/add`,
        name: 'Add contractor',
        component: () => import('./contractor-form.vue'),
        meta: {
            subject: 'contractors',
            actions: ['create'],
            purpose: 'Add a contractor company to the register.',
        },
    },
    {
        path: `${CONTRACTORS_PATH}/:id/edit`,
        name: 'Edit contractor',
        component: () => import('./contractor-form.vue'),
        meta: {
            subject: 'contractors',
            actions: ['update'],
            purpose: 'Edit contractor company details.',
        },
    },
    {
        path: `${CONTRACTORS_PATH}/:id`,
        name: 'View contractor',
        component: () => import('./view-contractor.vue'),
        meta: {
            subject: 'contractors',
            actions: ['read'],
            purpose: 'View contractor contacts, certificates, sites and clause links.',
        },
    },
]