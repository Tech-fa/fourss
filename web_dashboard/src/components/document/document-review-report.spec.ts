import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import DocumentReviewReport from './document-review-report.vue'

vi.mock('./endpoints', () => ({
    getDocumentReviewReport: vi.fn().mockResolvedValue({
        overdue: { byOwner: [{ id: 'u1', name: 'Alex', count: 1 }], bySite: [] },
        days0to30: { byOwner: [], bySite: [] },
        days31to60: { byOwner: [], bySite: [] },
        days61to90: { byOwner: [], bySite: [] },
        days91to180: { byOwner: [], bySite: [] },
    }),
    DOCUMENT_REVIEW_ERROR_I18N_PREFIX: 'errors.document_review',
}))

vi.mock('@/components/common/endpoints', () => ({
    getUsersWithPermissions: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/components/sites/endpoints', () => ({
    getSites: vi.fn().mockResolvedValue({ data: [] }),
}))

vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({}) }))
vi.mock('@/stores/notification', () => ({ useToast: () => ({ showToast: vi.fn() }) }))

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            nav: { documents: 'Documents' },
            document: {
                main: { breadcrumb: 'Documents' },
                review: {
                    report: {
                        title: 'Report',
                        filter_owner_all: 'All',
                        filter_site_all: 'All',
                        by_owner: 'Owner',
                        by_site: 'Site',
                        empty: 'None',
                        bucket_overdue: 'Overdue',
                        bucket_0_30: '0-30',
                        bucket_31_60: '31-60',
                        bucket_61_90: '61-90',
                        bucket_91_180: '91-180',
                        refresh: 'Refresh',
                        filter_owner: 'Owner',
                        filter_site: 'Site',
                        ohsa_only: 'OHSA',
                    },
                },
            },
        },
    },
})

describe('document-review-report', () => {
    it('renders overdue bucket after load', async () => {
        const wrapper = mount(DocumentReviewReport, {
            global: { plugins: [i18n] },
        })
        await flushPromises()
        expect(wrapper.find('[test-id="review-report-bucket-overdue"]').exists()).toBe(true)
        expect(wrapper.text()).toContain('Alex')
    })
})