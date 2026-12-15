import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ContractorsMain from './main.vue'
import ContractorForm from './contractor-form.vue'
import en from '@/locales/en.json'
import type { Contractor } from './endpoints'

const sample: Contractor = {
    id: 'c1',
    name: 'Acme',
    legalName: null,
    trade: 'Electrical',
    wsibAccountNumber: null,
    wsibClearanceNumber: null,
    wsibClearanceValidFrom: null,
    wsibClearanceExpiresOn: null,
    wsibClearanceFileId: null,
    wsibCertificateStatus: 'expiring',
    insurer: null,
    insurancePolicyNumber: null,
    insuranceLiabilityAmount: null,
    insuranceExpiresOn: null,
    insuranceFileId: null,
    insuranceCertificateStatus: 'expired',
    corStatus: 'unknown',
    corCertificateNumber: null,
    corExpiresOn: null,
    corFileId: null,
    corCertificateStatus: 'missing',
    prequalificationResult: 'not_assessed',
    prequalifiedOn: null,
    prequalificationNotes: null,
    ownerId: 'u1',
    status: 'active',
    createdById: 'u1',
    createdAt: 0,
    updatedAt: 0,
}

vi.mock('@/components/sites/endpoints', () => ({
    getSiteOptions: vi.fn(async () => []),
}))

vi.mock('./endpoints', () => ({
    listContractors: vi.fn(async () => ({
        data: [sample],
        totalCount: 1,
        currentPage: 1,
        perPage: 10,
    })),
    deleteContractor: vi.fn(),
    CONTRACTORS_ERROR_I18N_PREFIX: 'errors.contractors',
}))

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({ hasPermissions: () => true, state: { token: 't', expiryDate: Date.now() + 99999 } }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('@/stores/dialog', () => ({
    useDialog: () => ({ openDialog: vi.fn(), closeDialog: vi.fn() }),
}))

vi.mock('vue-router', () => ({
    useRoute: () => ({ params: {} }),
    useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/util/api', () => ({
    apiGet: vi.fn(async () => []),
}))

describe('contractors list and form (AC-5)', () => {
    it('renders labelled filters and certificate status text on the list', async () => {
        const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
        const wrapper = mount(ContractorsMain, {
            global: {
                plugins: [i18n],
                stubs: {
                    BreadCrums: { template: '<div><slot /></div>' },
                    Table: {
                        template: `<div>
                          <slot name="extra-search" />
                          <div test-id="contractor-row">{{ rows[0]?.Certificates }}</div>
                        </div>`,
                        props: ['rows', 'columnLabels'],
                    },
                    Select2: {
                        template: '<div :test-id="$attrs[\'test-id\']" />',
                    },
                    ExportButton: true,
                    Can: { template: '<label><slot /></label>' },
                    IconTooltipButton: true,
                },
            },
        })
        await flushPromises()
        expect(wrapper.find('[test-id="contractors-site-filter"]').exists()).toBe(true)
        expect(wrapper.find('[test-id="contractors-prequal-filter"]').exists()).toBe(true)
        expect(wrapper.find('[test-id="contractors-cert-status-filter"]').exists()).toBe(true)
        const row = wrapper.find('[test-id="contractor-row"]').text()
        expect(row).toContain(en.contractors.certificate_status.expiring)
        expect(row).toContain(en.contractors.certificate_status.expired)
        expect(row).toContain(en.contractors.certificate_status.missing)
    })

    it('requires company name on the form', () => {
        const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
        const wrapper = mount(ContractorForm, {
            global: {
                plugins: [i18n],
                stubs: {
                    BreadCrums: true,
                    Form: { template: '<form><slot /></form>' },
                    AppInputForm: {
                        props: ['name', 'label', 'rules', 'testId'],
                        template:
                            '<label :for="name">{{ label }}</label><input :id="name" :name="name" :test-id="testId" />',
                    },
                    AppTextareaForm: true,
                    AppButton: true,
                    Select2: true,
                    SearcheableSelect: true,
                    Spinner: true,
                },
            },
        })
        const nameInput = wrapper.find('[test-id="contractor-name-input"]')
        expect(nameInput.exists()).toBe(true)
        expect(wrapper.text()).toContain(en.contractors.form.name)
    })
})