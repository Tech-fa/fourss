export const importsRoutes = [
    {
        path: '/admin/imports',
        name: 'Imports',
        component: () => import('./mainView.vue'),
        meta: {
            subject: 'imports',
            actions: ['read', 'create'],
            purpose:
                'Upload organization CSV files (sites, areas, job roles, people), preview row-level errors, and commit all rows or none. Agents fill the form and upload; only the user clicks Commit.',
        },
    },
]