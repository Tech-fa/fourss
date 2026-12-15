import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import RequestChangeDialog from './request-change-dialog.vue'

vi.mock('./endpoints', () => ({
    createActionChangeRequest: vi.fn(),
    ACTION_CHANGE_REQUEST_ERROR_I18N_PREFIX: 'errors.action_change_request'
}))

vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({}) }))
vi.mock('@/stores/notification', () => ({ useToast: () => ({ showToast: vi.fn() }) }))
vi.mock('@/util/api', () => ({ apiPost: vi.fn().mockResolvedValue([]) }))

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            actionChangeRequest: {
                typeLabel: 'Change type',
                typeDueDate: 'New due date',
                typeOwner: 'New owner',
                newDueDateLabel: 'Proposed due date',
                newOwnerLabel: 'Proposed owner',
                reasonLabel: 'Reason',
                submit: 'Submit'
            },
            common: { cancel: 'Cancel' }
        }
    }
})

describe('request-change-dialog (AC-5)', () => {
    it('shows due date field for due_date type', async () => {
        const wrapper = mount(RequestChangeDialog, {
            props: { actionId: 'a1', parentPermissionSubject: 'risks' },
            global: { plugins: [i18n] }
        })
        await wrapper.vm.$nextTick()
        expect(wrapper.find('#acr-due-date').exists()).toBe(true)
        expect(wrapper.find('#acr-owner').exists()).toBe(false)
    })

    it('shows owner select when type is owner', async () => {
        const wrapper = mount(RequestChangeDialog, {
            props: { actionId: 'a1', parentPermissionSubject: 'risks' },
            global: { plugins: [i18n] }
        })
        const vm = wrapper.vm as any
        vm.typeOption = { id: 'owner', label: 'New owner' }
        await wrapper.vm.$nextTick()
        expect(wrapper.find('[test-id="action-change-request-owner"]').exists()).toBe(true)
    })
})