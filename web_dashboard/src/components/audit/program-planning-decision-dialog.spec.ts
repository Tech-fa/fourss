import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import ProgramPlanningDecisionDialog from './program-planning-decision-dialog.vue'
import type { AuditFrequencySuggestion } from './endpoints'

const sampleSuggestion: AuditFrequencySuggestion = {
    subjectType: 'site',
    siteId: 's1',
    siteName: 'Plant A',
    signals: [],
    score: 5,
    suggestedIntervalMonths: 12
}

describe('program planning decision dialog', () => {
    it('requires interval and reason on override submit', async () => {
        const onConfirm = vi.fn()
        const wrapper = mount(ProgramPlanningDecisionDialog, {
            props: {
                mode: 'override',
                suggestion: sampleSuggestion,
                onConfirm,
                onCancel: () => {}
            },
            global: { plugins: [createPinia(), i18n] }
        })

        await wrapper.find('form').trigger('submit.prevent')
        await wrapper.vm.$nextTick()
        expect(onConfirm).not.toHaveBeenCalled()
    })

    it('calls onConfirm for accept without override fields', async () => {
        const onConfirm = vi.fn()
        const wrapper = mount(ProgramPlanningDecisionDialog, {
            props: {
                mode: 'accept',
                suggestion: sampleSuggestion,
                onConfirm,
                onCancel: () => {}
            },
            global: { plugins: [createPinia(), i18n] }
        })

        await wrapper.find('form').trigger('submit.prevent')
        expect(onConfirm).toHaveBeenCalledWith({})
    })
})