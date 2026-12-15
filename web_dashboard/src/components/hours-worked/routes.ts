export const HOURS_WORKED_PATH = '/organization/hours-worked'

export const hoursWorkedRoutes = [
    {
        path: HOURS_WORKED_PATH,
        name: 'Hours Worked',
        component: () => import('./main.vue'),
        meta: {
            subject: 'hours_worked',
            actions: ['read'],
            purpose: 'Record and review monthly hours worked per site for employees and contractors.',
        },
    },
]