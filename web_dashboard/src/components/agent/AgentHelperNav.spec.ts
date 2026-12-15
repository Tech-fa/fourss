import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { useAiStatusStore } from '@/components/ai/store/useAiStatus'
import AgentHelperDialog from './AgentHelperDialog.vue'
import AgentHelperNav from './AgentHelperNav.vue'

function mountNav(agentHelper = true) {
    const pinia = createPinia()
    setActivePinia(pinia)
    useAiStatusStore().$patch({
        status: {
            envLocked: false,
            agent_helper: agentHelper,
            document_text: true,
            clause_suggestions: true,
        },
        loaded: true,
    })
    return mount(AgentHelperNav, {
        global: { plugins: [pinia, i18n] },
    })
}

function mountDialog() {
    return mount(AgentHelperDialog, {
        props: { onClose: () => undefined },
        global: { plugins: [createPinia(), i18n] }
    })
}

describe('agent helper controls', () => {
    afterEach(() => {
        delete window.__buhoHost
    })

    it('opens the dialog from the nav without a toggle', () => {
        const nav = mountNav()
        const dialog = mountDialog()

        expect(nav.find('[test-id="agent-helper-toggle"]').exists()).toBe(false)
        expect(dialog.find('[test-id="agent-helper-turn-on"]').exists()).toBe(false)
        expect(dialog.find('[test-id="agent-helper-turn-off"]').exists()).toBe(false)
        expect(dialog.text()).toContain('Copy the MCP URL')
    })

    it('hides the nav when the agent_helper feature is off', () => {
        const nav = mountNav(false)
        expect(nav.find('[test-id="agent-helper-nav"]').exists()).toBe(false)
    })

    it('explains Buho auto-connect in the dialog', () => {
        window.__buhoHost = true
        const nav = mountNav()
        const dialog = mountDialog()

        expect(nav.find('[test-id="agent-helper-toggle"]').exists()).toBe(false)
        expect(nav.text()).toContain('Agent helper')
        expect(dialog.text()).toContain('Buho connects other agents')
        expect(dialog.find('[test-id="agent-helper-turn-on"]').exists()).toBe(false)
        expect(dialog.find('[test-id="agent-helper-turn-off"]').exists()).toBe(false)
    })
})