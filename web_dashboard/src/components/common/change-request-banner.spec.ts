import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import ChangeRequestBanner from './change-request-banner.vue'
import type { ActionChangeRequestResponse } from './endpoints'

vi.mock('./endpoints', () => ({
    decideActionChangeRequest: vi.fn(),
    ACTION_CHANGE_REQUEST_ERROR_I18N_PREFIX: 'errors.action_change_request'
}))

vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({}) }))
vi.mock('@/stores/notification', () => ({ useToast: () => ({ showToast: vi.fn() }) }))

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            actionChangeRequest: {
                bannerTitle: 'Pending',
                reasonLabel: 'Reason',
                decisionNoteLabel: 'Note',
                proposedDueDate: 'Due {date}',
                approve: 'Approve',
                reject: 'Reject'
            },
            common: { success: 'OK', error: 'Error' }
        }
    }
})

const request = {
    id: 'cr-1',
    actionId: 'a1',
    type: 'due_date' as const,
    requestedBy: { id: 'o1', fname: 'A', lname: 'B', email: 'a@b.com' },
    proposedDueDate: Date.now(),
    reason: 'Need more time please',
    status: 'pending' as const,
    createdAt: Date.now()
} as ActionChangeRequestResponse

describe('change-request-banner (AC-5)', () => {
    it('renders approve and reject with labels', () => {
        const wrapper = mount(ChangeRequestBanner, {
            props: { request },
            global: { plugins: [i18n] }
        })
        expect(wrapper.find('[test-id="action-change-request-approve"]').text()).toContain('Approve')
        expect(wrapper.find('[test-id="action-change-request-reject"]').text()).toContain('Reject')
        expect(wrapper.find('[test-id="action-change-request-decision-note"]').exists()).toBe(true)
    })
})