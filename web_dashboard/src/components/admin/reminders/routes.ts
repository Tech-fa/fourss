export const reminderRoutes = [
    {
        path: '/admin/reminders',
        name: 'Reminders',
        component: () => import('./mainView.vue'),
        meta: {
            subject: 'reminders',
            actions: ['read'],
            purpose:
                'Configure reminder rules, overdue escalations, and review the sent log for administrators.',
        },
    },
]
