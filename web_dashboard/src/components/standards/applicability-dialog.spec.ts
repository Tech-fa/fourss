import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import ApplicabilityDialog from './applicability-dialog.vue'
import { applicabilitySaveEnabled } from './clause-tree-utils'

describe('applicability dialog', () => {
    it('requires a justification before save when not applicable', async () => {
        expect(applicabilitySaveEnabled(true, '')).toBe(true)
        expect(applicabilitySaveEnabled(false, 'short')).toBe(false)
        expect(applicabilitySaveEnabled(false, 'No contractors are engaged at any site')).toBe(
            true
        )

        const wrapper = mount(ApplicabilityDialog, {
            props: {
                open: true,
                clauseNumber: '6.1.2',
                initialApplicable: false,
                initialJustification: ''
            },
            global: { plugins: [createPinia(), i18n] }
        })

        const save = wrapper.get('button[type="submit"]')
        expect((save.element as HTMLButtonElement).disabled).toBe(true)

        await wrapper.get('#justification').setValue('No contractors are engaged at any site')
        expect((save.element as HTMLButtonElement).disabled).toBe(false)
    })
})