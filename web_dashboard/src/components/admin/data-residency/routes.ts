export const dataResidencyRoutes = [
  {
    path: '/admin/data-residency',
    name: 'DataResidency',
    component: () => import('./mainView.vue'),
    meta: {
      subject: 'data_residency',
      actions: ['read'],
      purpose:
        'See whether this installation keeps its data in Canada and which flows leave it.',
    },
  },
]