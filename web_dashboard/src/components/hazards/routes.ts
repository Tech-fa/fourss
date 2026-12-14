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
            actions: ['read']
        }
    },
    {
        path: '/plan/hazards/add',
        name: 'Add Hazard',
        component: AddHazard,
        meta: {
            subject: 'hazards',
            actions: ['create']
        }
    },
    {
        path: '/plan/hazards/:id/edit',
        name: 'Edit Hazard',
        component: AddHazard,
        meta: {
            subject: 'hazards',
            actions: ['update']
        }
    },
    {
        path: '/plan/hazards/:id',
        name: 'View Hazard',
        component: ViewHazard,
        meta: {
            subject: 'hazards',
            actions: ['read']
        }
    },
    {
        path: HAZARDS_LIST_PATH,
        name: 'Hazards',
        component: HazardsMain,
        meta: {
            subject: 'hazards',
            actions: ['read']
        }
    }
]