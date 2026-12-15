import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import ClauseLinksPanel from './ClauseLinksPanel.vue'
import * as endpoints from './endpoints'

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        state: { token: 't' },
        renewToken: vi.fn(),
        hasPermissions: () => true,
    }),
}))

vi.mock('@/stores/dialog', () => ({
    useDialog: () => ({
        openDialog: vi.fn(),
        closeDialog: vi.fn(),
    }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

const sampleLinks = [
    {
        id: 'link-1',
        clauseId: 'c-92',
        clauseNumber: '9.2',
        clauseTitle: 'Internal audit',
        standardVersionId: 'sv-iso',
        standardVersionLabel: 'ISO 45001:2018',
        recordType: 'document',
        recordId: 'doc-1',
        recordVersionId: null,
        source: 'manual' as const,
        ruleId: null,
        note: 'Policy pack',
        resolvedVersion: { id: '2', label: 'v2', pinned: false },
        clauseApplicable: true,
    },
    {
        id: 'link-2',
        clauseId: 'c-75',
        clauseNumber: '7.5',
        clauseTitle: 'Documented information',
        standardVersionId: 'sv-iso',
        standardVersionLabel: 'ISO 45001:2018',
        recordType: 'document',
        recordId: 'doc-1',
        recordVersionId: '1',
        source: 'rule' as const,
        ruleId: 'rule-1',
        note: null,
        resolvedVersion: { id: '1', label: 'v1', pinned: true },
        clauseApplicable: false,
    },
]

describe('ClauseLinksPanel (AC-7)', () => {
    it('groups links by standard version and shows source and version chips', async () => {
        vi.spyOn(endpoints, 'listEvidenceLinksForRecord').mockResolvedValue({
            items: sampleLinks,
            total: 2,
            page: 1,
            perPage: 100,
        })
        const wrapper = mount(ClauseLinksPanel, {
            props: {
                recordType: 'document',
                recordId: 'doc-1',
                recordVersionId: '2',
                canEdit: true,
            },
            global: {
                plugins: [i18n],
                stubs: {
                    Can: { template: '<div><slot /></div>' },
                    AiSuggestionsPanel: true,
                },
            },
        })
        await flushPromises()
        const panel = wrapper.get('[test-id="clause-links-panel"]')
        expect(panel.text()).toContain('ISO 45001:2018')
        expect(panel.text()).toContain('9.2')
        expect(panel.text()).toContain('Manual')
        expect(panel.text()).toContain('v2')
        expect(panel.text()).toContain('Rule')
        expect(wrapper.find('[test-id="clause-links-add-button"]').exists()).toBe(true)
    })

    it('calls pin when toggling document version pin', async () => {
        vi.spyOn(endpoints, 'listEvidenceLinksForRecord').mockResolvedValue({
            items: [sampleLinks[0]],
            total: 1,
            page: 1,
            perPage: 100,
        })
        const pin = vi.spyOn(endpoints, 'pinEvidenceLink').mockResolvedValue(sampleLinks[0])
        const wrapper = mount(ClauseLinksPanel, {
            props: {
                recordType: 'document',
                recordId: 'doc-1',
                recordVersionId: '2',
                canEdit: true,
            },
            global: {
                plugins: [i18n],
                stubs: {
                    Can: { template: '<div><slot /></div>' },
                    AiSuggestionsPanel: true,
                },
            },
        })
        await flushPromises()
        await wrapper.get('[test-id="clause-link-pin-toggle-link-1"]').trigger('click')
        await flushPromises()
        expect(pin).toHaveBeenCalledWith('link-1', '2', expect.anything())
    })

    it('hides add and remove controls when canEdit is false', async () => {
        vi.spyOn(endpoints, 'listEvidenceLinksForRecord').mockResolvedValue({
            items: sampleLinks,
            total: 2,
            page: 1,
            perPage: 100,
        })
        const wrapper = mount(ClauseLinksPanel, {
            props: { recordType: 'document', recordId: 'doc-1', canEdit: false },
            global: {
                plugins: [i18n],
                stubs: {
                    Can: { template: '<div><slot /></div>' },
                    AiSuggestionsPanel: true,
                },
            },
        })
        await flushPromises()
        expect(wrapper.find('[test-id="clause-links-add-button"]').exists()).toBe(false)
        expect(wrapper.find('[test-id="clause-link-remove-link-1"]').exists()).toBe(false)
    })
})