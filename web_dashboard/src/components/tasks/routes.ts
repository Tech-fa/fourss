import Tasks from './my-tasks.vue'
import ViewImmediateAction from './view-immediate-action.vue'
import ViewCorrectiveAction from './view-corrective-action.vue'

export const USER_TASK_ERROR_I18N_PREFIX = 'errors.user_task' as const

export const tasksRoutes = [
    {
        path: '/tasks',
        redirect: '/inbox'
    },
    {
        path: '/tasks/my-tasks',
        name: 'TasksLegacy',
        component: Tasks,
        meta: {
            purpose: 'Legacy my tasks list (redirect users to Inbox).',
            subject: 'immediate_actions',
            actions: ['read', 'read_own']
        }
    },
    {
        path: '/tasks/immediate-actions/:id',
        name: 'View Immediate Action',
        component: ViewImmediateAction,
        meta: {
            subject: 'immediate_actions',
            actions: ['read', 'read_own']
        }
    },
    {
        path: '/tasks/corrective-actions/:id',
        name: 'View Corrective Action',
        component: ViewCorrectiveAction,
        meta: {
            subject: 'non_conformity_corrective_actions',
            actions: ['read']
        }
    },
]
