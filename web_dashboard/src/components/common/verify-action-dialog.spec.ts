import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'
import VerifyActionDialog from './verify-action-dialog.vue'

const i18n = createI18n({
    legacy: false,
    locale: 'en',
    messages: {
        en: {
            immediateActions: {
                verifyDialogTitle: 'Verify',
                evidenceSeenLabel: 'Evidence seen',
                verify: 'Verify',
                reject: 'Reject'
            },
            common: { cancel: 'Cancel' }
        }
    }
})

describe('verify-action-dialog (AC-10)', () => {
    it('keeps Verify disabled until evidence has enough text', async () => {
        const wrapper = mount(VerifyActionDialog, {
            props: { open: true },
            global: {
                plugins: [i18n],
                stubs: { AppButton: true }
            }
        })
        expect((wrapper.vm as { verifyDisabled: boolean }).verifyDisabled).toBe(true)
        await wrapper.find('[test-id="verify-action-evidence"]').setValue('short')
        expect((wrapper.vm as { verifyDisabled: boolean }).verifyDisabled).toBe(true)
        await wrapper
            .find('[test-id="verify-action-evidence"]')
            .setValue('Saw guard installed on press 4')
        expect((wrapper.vm as { verifyDisabled: boolean }).verifyDisabled).toBe(false)
    })
})