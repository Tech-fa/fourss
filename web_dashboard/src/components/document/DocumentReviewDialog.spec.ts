import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import DocumentReviewDialog from './DocumentReviewDialog.vue'

vi.mock('./endpoints', () => ({
    createDocumentReview: vi.fn().mockResolvedValue({ id: 'r1' }),
    DOCUMENT_REVIEW_ERROR_I18N_PREFIX: 'errors.document_review',
}))

vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({}) }))
vi.mock('@/stores/notification', () => ({ useToast: () => ({ showToast: vi.fn() }) }))

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            document: {
                review: {
                    dialog: {
                        title: 'Record periodic review',
                        outcome_label: 'Outcome',
                        outcome_no_change: 'No change',
                        outcome_revise: 'Revise',
                        comment_label: 'Comment',
                        reason_label: 'Reason',
                        submit: 'Submit',
                    },
                },
            },
            common: { cancel: 'Cancel' },
        },
    },
})

describe('DocumentReviewDialog', () => {
    it('shows reason field when outcome is revise', async () => {
        const wrapper = mount(DocumentReviewDialog, {
            props: {
                documentId: 'd1',
                onCancel: () => {},
                onSuccess: () => {},
            },
            global: { plugins: [i18n] },
        })
        const vm = wrapper.vm as any
        vm.outcome = 'revise'
        await wrapper.vm.$nextTick()
        expect(wrapper.find('[test-id="document-review-reason"]').exists()).toBe(true)
    })

    it('hides reason field for no_change outcome', async () => {
        const wrapper = mount(DocumentReviewDialog, {
            props: {
                documentId: 'd1',
                onCancel: () => {},
                onSuccess: () => {},
            },
            global: { plugins: [i18n] },
        })
        expect(wrapper.find('[test-id="document-review-reason"]').exists()).toBe(false)
    })
})