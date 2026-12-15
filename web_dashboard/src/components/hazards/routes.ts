import HazardsMain from './main.vue'
import HazardSettings from './hazard-settings.vue'
import AddHazard from './add-hazard.vue'
import ViewHazard from './view-hazard.vue'

export const HAZARDS_LIST_PATH = '/plan/hazards'

export const hazardsRoutes = [
    {
        path: '/plan/hazards/settings',
        name: 'Hazard Settings',
        component: HazardSettings,
        meta: {
            subjects: ['hazard_types'],
            actions: ['read'],
            purpose: 'Manage ISO hazard categories and custom subcategories.'
        }
    },
    {
        path: '/plan/hazards/add',
        name: 'Add Hazard',
        component: AddHazard,
        meta: {
            subject: 'hazards',
            actions: ['create'],
            purpose: 'Register a hazard with category and team.'
        }
    },
    {
        path: '/plan/hazards/:id/edit',
        name: 'Edit Hazard',
        component: AddHazard,
        meta: {
            subject: 'hazards',
            actions: ['update'],
            purpose: 'Update hazard details and risk assessment links.'
        }
    },
    {
        path: '/plan/hazards/:id',
        name: 'View Hazard',
        component: ViewHazard,
        meta: {
            subject: 'hazards',
            actions: ['read'],
            purpose: 'View hazard details and linked assessments.'
        }
    },
    {
        path: HAZARDS_LIST_PATH,
        name: 'Hazards',
        component: HazardsMain,
        meta: {
            subject: 'hazards',
            actions: ['read'],
            purpose: 'List and search the hazard register.'
        }
    }
]