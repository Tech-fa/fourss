import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import AiSuggestionsPanel from './AiSuggestionsPanel.vue'
import * as endpoints from './endpoints'
import { useAiStatusStore } from './store/useAiStatus'

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        state: { token: 't' },
        renewToken: vi.fn(),
        hasPermissions: () => true,
    }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

const sample = {
    id: 'sug-1',
    recordType: 'document',
    recordId: 'doc-1',
    clauseId: 'clause-1',
    clauseNumber: '6.1.2',
    clauseTitle: 'Hazard identification',
    rationale: 'The text describes hazard identification.',
    status: 'pending',
    rejectReason: null,
    citation: { passage: 'We identify hazards during walkthroughs.', page: 2, sourceType: 'record' },
    evidenceLinkId: null,
}

describe('AiSuggestionsPanel', () => {
    it('accepts and rejects pending suggestions', async () => {
        vi.spyOn(endpoints, 'listClauseSuggestions').mockResolvedValue([sample])
        const decide = vi.spyOn(endpoints, 'decideClauseSuggestion').mockResolvedValue({
            ...sample,
            status: 'accepted',
        })

        const pinia = createPinia()
        setActivePinia(pinia)
        useAiStatusStore().$patch({
            status: {
                envLocked: false,
                agent_helper: true,
                document_text: true,
                clause_suggestions: true,
            },
            loaded: true,
        })

        const wrapper = mount(AiSuggestionsPanel, {
            props: { recordType: 'document', recordId: 'doc-1', canEdit: true },
            global: {
                plugins: [pinia, i18n],
                stubs: { Can: { template: '<div><slot /></div>' } },
            },
        })

        await flushPromises()
        expect(wrapper.find('[test-id="ai-suggestion-sug-1"]').exists()).toBe(true)

        await wrapper.find('[test-id="ai-suggestion-accept-sug-1"]').trigger('click')
        await flushPromises()
        expect(decide).toHaveBeenCalledWith('sug-1', { decision: 'accepted' }, expect.anything())

        vi.spyOn(endpoints, 'listClauseSuggestions').mockResolvedValue([
            { ...sample, id: 'sug-2', status: 'pending' },
        ])
        await wrapper.setProps({ recordId: 'doc-2' })
        await flushPromises()

        const rejectSpy = vi.spyOn(endpoints, 'decideClauseSuggestion').mockResolvedValue({
            ...sample,
            id: 'sug-2',
            status: 'rejected',
        })
        await wrapper.find('[test-id="ai-suggestion-reject-sug-2"]').trigger('click')
        await flushPromises()
        expect(rejectSpy).toHaveBeenCalledWith('sug-2', { decision: 'rejected' }, expect.anything())
    })
})