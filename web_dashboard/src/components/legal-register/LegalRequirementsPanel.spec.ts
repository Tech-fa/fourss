import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import LegalRequirementsPanel from './LegalRequirementsPanel.vue'

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        state: { isLoggedIn: true },
        hasPermissions: () => true,
    }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('./endpoints', () => ({
    LEGAL_ERROR_I18N_PREFIX: 'errors.legal',
    requirementsByRecord: vi.fn().mockResolvedValue([
        {
            id: 'req-1',
            section: 's.1',
            summary: 'Wear PPE',
            instrumentId: 'inst',
            instrumentTitle: 'OHSA',
            instrumentCitation: 'OHSA',
        },
    ]),
    getRequirementLinks: vi.fn(),
    replaceRequirementLinks: vi.fn(),
}))

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            legalRegister: {
                panel: {
                    title: 'Legal requirements',
                    loading: 'Loading…',
                    empty: 'None',
                    link: 'Link requirement',
                    unlink: 'Unlink',
                },
            },
            common: { success: 'OK', error: 'Error', cancel: 'Cancel' },
            errors: { legal: {} },
        },
    },
})

describe('LegalRequirementsPanel', () => {
    it('renders linked requirements', async () => {
        const wrapper = mount(LegalRequirementsPanel, {
            props: {
                recordType: 'hazard',
                recordId: 'h1',
                canEdit: true,
            },
            global: { plugins: [i18n], stubs: { Can: true, RouterLink: true, RequirementLinkDialog: true } },
        })
        await flushPromises()
        await wrapper.vm.$nextTick()
        expect(wrapper.find('[test-id="legal-requirements-list"]').exists()).toBe(true)
        expect(wrapper.text()).toContain('Wear PPE')
    })
})