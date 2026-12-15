export const purgeRoutes = [
  {
    path: '/admin/purge',
    name: 'Purge',
    component: () => import('./mainView.vue'),
    meta: {
      subject: 'purge',
      actions: ['read', 'delete'],
      purpose:
        'Permanently remove soft-deleted records with a required reason and audit log. Agents must not purge.',
    },
  },
]