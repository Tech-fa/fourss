export const evidenceBinderRoutes = [
    {
        path: '/check/evidence-binder',
        name: 'Evidence Binder',
        component: () => import('./evidence-binder.vue'),
        meta: {
            subject: 'evidence_binder',
            actions: ['read', 'update'],
            purpose:
                'Review per-clause controlling documents, records, audit results, stale flags, and crosswalk evidence candidates.',
        },
    },
]