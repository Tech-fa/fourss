import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import GapMain from '@/components/gap/main.vue'
import { useAiStatusStore } from '@/components/ai/store/useAiStatus'

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        state: { token: 't', isLoggedIn: true },
        renewToken: vi.fn(),
        hasPermissions: () => true,
    }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('@/components/gap/endpoints', () => ({
    listGapAssessments: vi.fn().mockResolvedValue({ data: [], currentPage: 1, perPage: 10, total: 0 }),
    deleteGapAssessment: vi.fn(),
    GAP_ERROR_I18N_PREFIX: 'errors.gap',
    gapApiErrorBody: vi.fn(),
}))

describe('StartReadinessScanDialog (AC-6)', () => {
    it('hides the start readiness scan entry when readiness_scan is off', async () => {
        const pinia = createPinia()
        setActivePinia(pinia)
        useAiStatusStore().$patch({
            status: {
                envLocked: false,
                agent_helper: true,
                document_text: true,
                clause_suggestions: true,
                readiness_scan: false,
            },
            loaded: true,
        })
        const wrapper = mount(GapMain, {
            global: {
                plugins: [pinia, i18n],
                stubs: {
                    BreadCrums: true,
                    Table: true,
                    Can: { template: '<div><slot /></div>' },
                    IconTooltipButton: {
                        template: '<button><slot /></button>',
                        inheritAttrs: true,
                    },
                    Select2: true,
                    StartReadinessScanDialog: true,
                },
            },
        })
        await wrapper.vm.$nextTick()
        expect(wrapper.find('[test-id="gap-readiness-scan-button"]').exists()).toBe(false)
    })

})