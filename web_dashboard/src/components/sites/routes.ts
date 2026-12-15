export const SITES_LIST_PATH = '/admin/sites'

export const sitesRoutes = [
    {
        path: SITES_LIST_PATH,
        name: 'Sites',
        component: () => import('./main.vue'),
        meta: {
            subject: 'sites',
            actions: ['read'],
            purpose: 'List sites and areas in the organization.',
        },
    },
    {
        path: '/admin/sites/add',
        name: 'Add Site',
        component: () => import('./site-form.vue'),
        meta: {
            subject: 'sites',
            actions: ['create'],
            purpose: 'Create a new site.',
        },
    },
    {
        path: '/admin/sites/:id/edit',
        name: 'Edit Site',
        component: () => import('./site-form.vue'),
        meta: {
            subject: 'sites',
            actions: ['update'],
            purpose: 'Update a site.',
        },
    },
    {
        path: '/admin/sites/:id',
        name: 'View Site',
        component: () => import('./view-site.vue'),
        meta: {
            subject: 'sites',
            actions: ['read'],
            purpose: 'Read a site and manage its areas.',
        },
    },
]