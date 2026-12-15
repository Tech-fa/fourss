import AddCategory from './add-category.vue'
import Settings from './settings.vue'
import Main from './main.vue'
import AddNonConformities from './add-non-conformitites.vue'
import ViewNonConformities from './view-non-conformities.vue'
import AddCorrectiveActions from './add-corrective-actions.vue'
import AddInvestigation from './add-investigation.vue'
import RootCauseAnalysis from './root-cause-analysis.vue'
import ViewCorrectiveActions from './view-corrective-actions.vue'

export const nonConformityRoutes = [
    {
        path: '/act/non-conformities/add-category',
        name: 'Add Non-Conformity Category',
        component: AddCategory,
        meta: {
            subject: 'non_conformity_categories',
            actions: ['create'],
            purpose: 'Create a non-conformity category and its custom fields.',
        },
    },
    {
        path: '/act/non-conformities/add-category/:id',
        name: 'Edit Non-Conformity Category',
        component: AddCategory,
        meta: {
            subject: 'non_conformity_categories',
            actions: ['update'],
            purpose: 'Update a non-conformity category and its custom fields.',
        },
    },
    {
        path: '/act/non-conformities/settings',
        name: 'Non-Conformity Settings',
        component: Settings,
        meta: {
            subjects: [
                'non_conformity_categories',
                'non_conformity_types',
                'non_conformity_risk_levels',
                'non_conformity_representatives',
                'nc_cause_categories',
            ],
            actions: ['read'],
            purpose: 'Configure non-conformity categories, types, risk levels, representatives, and cause categories.',
        },
    },
    {
        path: '/act/non-conformities',
        name: 'Non-Conformities',
        component: Main,
        meta: {
            subject: 'non_conformities',
            actions: ['read'],
            purpose: 'List and filter non-conformities in the organization.',
        },
    },
    {
        path: '/act/non-conformities/add',
        name: 'Add Non-Conformity',
        component: AddNonConformities,
        meta: {
            subject: 'non_conformities',
            actions: ['create'],
            purpose: 'Record a new non-conformity including source and requirements.',
        },
    },
    {
        path: '/act/non-conformities/:id/edit',
        name: 'Edit Non-Conformity',
        component: AddNonConformities,
        meta: {
            subject: 'non_conformities',
            actions: ['update'],
            purpose: 'Update an existing non-conformity record.',
        },
    },
    {
        path: '/act/non-conformities/:id',
        name: 'View Non-Conformity',
        component: ViewNonConformities,
        meta: {
            subjects: ['non_conformities', 'immediate_actions', 'corrective_actions'],
            actions: ['read'],
            purpose: 'View non-conformity details, extent, investigation, and corrective actions.',
        },
    },
    {
        path: '/act/non-conformities/:ncId/add-corrective-actions',
        name: 'Add Corrective Action',
        component: AddCorrectiveActions,
        meta: {
            subject: 'non_conformity_corrective_actions',
            actions: ['create'],
            purpose: 'Create a corrective action for a non-conformity.',
        },
    },
    {
        path: '/act/non-conformities/:ncId/:id/edit',
        name: 'Edit Corrective Action',
        component: AddCorrectiveActions,
        meta: {
            subject: 'non_conformity_corrective_actions',
            actions: ['update'],
            purpose: 'Update a non-conformity corrective action.',
        },
    },
    {
        path: '/act/non-conformities/add-investigation',
        name: 'Add Investigation',
        component: AddInvestigation,
        meta: {
            subject: 'non_conformities',
            actions: ['create'],
            purpose: 'Start an investigation linked to a non-conformity.',
        },
    },
    {
        path: '/act/non-conformities/:id/root-cause-analysis',
        name: 'Root Cause Analysis',
        component: RootCauseAnalysis,
        meta: {
            subject: 'non_conformities',
            actions: ['create'],
            purpose: 'Perform root cause analysis for a non-conformity.',
        },
    },
    {
        path: '/act/non-conformities/:ncId/corrective-actions/:id',
        name: 'View Corrective Action',
        component: ViewCorrectiveActions,
        meta: {
            subjects: [
                'non_conformity_corrective_actions',
                'ca_change_requests',
                'ca_effectiveness_evidences',
            ],
            actions: ['read'],
            purpose: 'View a corrective action and its effectiveness evidence.',
        },
    },
]