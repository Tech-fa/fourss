export const CONSULTATION_REPORT_PATH = '/do/consultation/report'

export const consultationRoutes = [
    {
        path: CONSULTATION_REPORT_PATH,
        name: 'ConsultationParticipationReport',
        component: () => import('./ParticipationReportView.vue'),
        meta: {
            subject: 'consultation_records',
            actions: ['read'],
            purpose:
                'Worker participation report for risk assessments and investigations over a chosen period.'
        }
    }
]