import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import ImmediateActions from './immediate-actions.vue'

vi.mock('./endpoints', () => ({
    listActions: vi.fn().mockResolvedValue([]),
    createAction: vi.fn(),
    IMMEDIATE_ACTION_ERROR_I18N_PREFIX: 'errors.immediate_action'
}))

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({})
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() })
}))

vi.mock('@/util/api', () => ({
    apiPost: vi.fn().mockResolvedValue([])
}))

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            immediateActions: {
                hierarchy: { administrative: 'Administrative', ppe: 'PPE' },
                justificationLabel: 'Justification',
                descriptionLabel: 'Description',
                assigneeLabel: 'Owner',
                verifierLabel: 'Verifier',
                dueDateLabel: 'Due',
                priorityLabel: 'Priority',
                hierarchyLabel: 'Level',
                addButton: 'Add',
                listTitle: 'Actions',
                tableDescription: 'Description',
                tableAssignee: 'Owner',
                tablePriority: 'Priority',
                tableDueDate: 'Due',
                tableStatus: 'Status',
                priority: { low: 'Low', medium: 'Medium', high: 'High' }
            },
            common: { cancel: 'Cancel' }
        }
    }
})

describe('immediate-actions (AC-10)', () => {
    it('shows justification when administrative level is chosen', async () => {
        const wrapper = mount(ImmediateActions, {
            props: {
                parentType: 'risk',
                parentId: 'r1',
                parentPermissionSubject: 'risks',
                canEdit: true
            },
            global: {
                plugins: [i18n],
                stubs: {
                    Can: { template: '<div><slot /></div>' },
                    Table: true,
                    Select2: true,
                    AppInput: true,
                    AppButton: true
                }
            }
        })
        expect(wrapper.find('[test-id="immediate-action-justification-field"]').exists()).toBe(
            false
        )
        ;(wrapper.vm as any).hierarchyLevel = { id: 'administrative', label: 'Administrative' }
        await wrapper.vm.$nextTick()
        expect(wrapper.find('[test-id="immediate-action-justification-field"]').exists()).toBe(
            true
        )
    })
})