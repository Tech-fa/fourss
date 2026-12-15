import ReadinessScanView from './ReadinessScanView.vue'

export const readinessScanRoutes = [
    {
        name: 'ReadinessScan',
        path: '/check/gap-assessments/:id/readiness-scan',
        meta: {
            subject: 'ai_suggestions',
            actions: ['read'],
            purpose: 'Follow and review an AI readiness scan of a gap assessment.',
        },
        component: ReadinessScanView,
    },
]