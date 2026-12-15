export const evidenceRulesRoutes = [
    {
        path: '/admin/evidence-rules',
        name: 'Evidence Rules',
        component: () => import('./mainView.vue'),
        meta: {
            subject: 'evidence_rules',
            actions: ['read', 'create', 'update', 'delete'],
            purpose:
                'Manage default clause mapping rules by record type. Rules auto-link new records; apply a rule to backfill existing records.',
        },
    },
]