export const OHS_MEETINGS_PATH = '/plan/ohs-meetings'

export const ohsMeetingsRoutes = [
    {
        path: OHS_MEETINGS_PATH,
        name: 'OH&S meetings',
        component: () => import('./main.vue'),
        meta: {
            subject: 'ohs_meetings',
            actions: ['read'],
            purpose: 'List annual all-employee OH&S meetings with yearly compliance warnings.',
        },
    },
    {
        path: `${OHS_MEETINGS_PATH}/add`,
        name: 'Add OH&S meeting',
        component: () => import('./meeting-form.vue'),
        meta: {
            subject: 'ohs_meetings',
            actions: ['create'],
            purpose: 'Plan a new annual OH&S meeting with site, leader and default agenda.',
        },
    },
    {
        path: `${OHS_MEETINGS_PATH}/:id`,
        name: 'OH&S meeting detail',
        component: () => import('./meeting-detail.vue'),
        meta: {
            subject: 'ohs_meetings',
            actions: ['read'],
            purpose: 'Manage agenda, attendance, worker input, minutes, evidence links and approval.',
        },
    },
    {
        path: `${OHS_MEETINGS_PATH}/:id/sign-in`,
        name: 'OH&S meeting sign-in',
        component: () => import('./sign-in.vue'),
        meta: {
            subject: 'ohs_meetings',
            actions: ['read'],
            purpose: 'Attendee signature sign-in on phone or shared tablet.',
        },
    },
]