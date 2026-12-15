import InspectionSettings from './inspection-settings.vue'
import InspectionTemplates from './templates.vue'
import InspectionTemplateDetail from './template-detail.vue'
import InspectionTemplateBuilder from './template-builder.vue'

export const INSPECTION_TEMPLATES_PATH = '/check/inspections/templates'

export const inspectionRoutes = [
    {
        name: 'Inspection templates',
        path: INSPECTION_TEMPLATES_PATH,
        meta: {
            subject: 'inspection_templates',
            actions: ['read'],
            purpose: 'List starter and custom inspection templates and open one to manage versions.',
        },
        component: InspectionTemplates,
    },
    {
        name: 'Inspection template detail',
        path: '/check/inspections/templates/:id',
        meta: {
            subject: 'inspection_templates',
            actions: ['read'],
            purpose: 'View version history, scope links, and start or publish draft versions.',
        },
        component: InspectionTemplateDetail,
    },
    {
        name: 'Inspection template builder',
        path: '/check/inspections/templates/:id/builder',
        meta: {
            subject: 'inspection_templates',
            actions: ['update'],
            purpose: 'Edit the draft checklist sections, items, answer types, and legal requirement links.',
        },
        component: InspectionTemplateBuilder,
    },
    {
        name: 'Inspection settings',
        path: '/check/inspections/settings',
        meta: {
            subject: 'equipment_types',
            actions: ['read'],
            purpose: 'Manage equipment types used to scope inspection templates and the equipment register.',
        },
        component: InspectionSettings,
    },
]