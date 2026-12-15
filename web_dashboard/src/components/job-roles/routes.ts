export const JOB_ROLES_LIST_PATH = '/admin/job-roles'

export const jobRolesRoutes = [
    {
        path: JOB_ROLES_LIST_PATH,
        name: 'Job Roles',
        component: () => import('./main.vue'),
        meta: {
            subject: 'job_roles',
            actions: ['read'],
            purpose: 'List job roles used across the organization.',
        },
    },
]