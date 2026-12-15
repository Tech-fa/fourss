export const CONTEXT_PROFILE_PATH = '/context-of-organization/profile'
export const CONTEXT_SCOPE_PATH = '/context-of-organization/scope'
export const CONTEXT_ISSUES_PATH = '/context-of-organization/issues'
export const CONTEXT_PARTIES_PATH = '/context-of-organization/interested-parties'

export const contextRoutes = [
    {
        path: CONTEXT_PROFILE_PATH,
        name: 'Organization Profile',
        component: () => import('./profile.vue'),
        meta: {
            subject: 'organization_profile',
            actions: ['read'],
            purpose: 'View and update the certification organization profile.',
        },
    },
    {
        path: CONTEXT_SCOPE_PATH,
        name: 'OH&S Scope',
        component: () => import('./scope.vue'),
        meta: {
            subject: 'ohs_scope',
            actions: ['read'],
            purpose: 'Maintain the OH&S management system scope and covered sites.',
        },
    },
    {
        path: CONTEXT_ISSUES_PATH,
        name: 'Context Issues',
        component: () => import('./issues.vue'),
        meta: {
            subject: 'issues',
            actions: ['read'],
            purpose: 'List internal and external context issues and climate determination.',
        },
    },
    {
        path: `${CONTEXT_ISSUES_PATH}/add`,
        name: 'Add Context Issue',
        component: () => import('./issue-form.vue'),
        meta: {
            subject: 'issues',
            actions: ['create'],
            purpose: 'Create a context issue or climate change determination.',
        },
    },
    {
        path: `${CONTEXT_ISSUES_PATH}/:id/edit`,
        name: 'Edit Context Issue',
        component: () => import('./issue-form.vue'),
        meta: {
            subject: 'issues',
            actions: ['update'],
            purpose: 'Update a context issue or climate change determination.',
        },
    },
    {
        path: `${CONTEXT_ISSUES_PATH}/:id`,
        name: 'View Context Issue',
        component: () => import('./view-issue.vue'),
        meta: {
            subject: 'issues',
            actions: ['read'],
            purpose: 'Read a context issue and manage clause links.',
        },
    },
    {
        path: CONTEXT_PARTIES_PATH,
        name: 'Interested Parties',
        component: () => import('./interested-parties.vue'),
        meta: {
            subject: 'interested_parties',
            actions: ['read'],
            purpose: 'List interested parties and their needs and expectations.',
        },
    },
    {
        path: `${CONTEXT_PARTIES_PATH}/add`,
        name: 'Add Interested Party',
        component: () => import('./party-form.vue'),
        meta: {
            subject: 'interested_parties',
            actions: ['create'],
            purpose: 'Create an interested party record.',
        },
    },
    {
        path: `${CONTEXT_PARTIES_PATH}/:id/edit`,
        name: 'Edit Interested Party',
        component: () => import('./party-form.vue'),
        meta: {
            subject: 'interested_parties',
            actions: ['update'],
            purpose: 'Update an interested party record.',
        },
    },
    {
        path: `${CONTEXT_PARTIES_PATH}/:id`,
        name: 'View Interested Party',
        component: () => import('./view-party.vue'),
        meta: {
            subject: 'interested_parties',
            actions: ['read'],
            purpose: 'Read an interested party and manage clause links.',
        },
    },
]