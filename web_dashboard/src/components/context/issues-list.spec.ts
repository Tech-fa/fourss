import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import IssuesList from './issues.vue'
import en from '@/locales/en.json'

vi.mock('./endpoints', () => ({
    getContextIssues: vi.fn(async (_auth, filters) => {
        if (filters?.kind === 'climate_change_determination') {
            return { data: [], totalCount: 0, perPage: 1, currentPage: 1 }
        }
        return { data: [], totalCount: 0, perPage: 10, currentPage: 1 }
    }),
    deleteContextIssue: vi.fn(),
    ISSUES_ERROR_I18N_PREFIX: 'errors.issues',
    ContextIssueKind: { ISSUE: 'issue', CLIMATE_CHANGE_DETERMINATION: 'climate_change_determination' },
}))

vi.mock('@/components/common/endpoints', () => ({
    getOrgUnits: vi.fn(async () => []),
}))

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        hasPermissions: () => true,
    }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('@/stores/dialog', () => ({
    useDialog: () => ({ openDialog: vi.fn(), closeDialog: vi.fn() }),
}))

describe('context issues list (AC-8)', () => {
    it('shows climate determination warning when none exists', async () => {
        const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
        const wrapper = mount(IssuesList, {
            global: {
                plugins: [i18n],
                stubs: {
                    BreadCrums: true,
                    Table: true,
                    Can: { template: '<div><slot /></div>' },
                    IconTooltipButton: true,
                    ExportButton: true,
                    Select2: true,
                    AppButton: { template: '<a><slot /></a>', props: ['href', 'buttonStyle'] },
                },
            },
        })
        await flushPromises()
        await wrapper.vm.$nextTick()
        expect(wrapper.find('[test-id="climate-determination-warning"]').exists()).toBe(true)
        expect(wrapper.find('[test-id="climate-determination-create"]').exists()).toBe(true)
    })
})