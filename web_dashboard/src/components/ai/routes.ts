export const aiRoutes = [
    {
        path: '/admin/ai',
        name: 'AiSettings',
        component: () => import('./AiSettingsView.vue'),
        meta: {
            subject: 'ai_settings',
            actions: ['read', 'update'],
            purpose:
                'Configure installation AI features and review AI call logs. Agents must not change settings or accept clause suggestions on behalf of users.',
        },
    },
]