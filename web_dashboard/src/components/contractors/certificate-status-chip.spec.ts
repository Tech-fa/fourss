import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CertificateStatusChip from './certificate-status-chip.vue'
import en from '@/locales/en.json'

describe('certificate status chip (AC-5)', () => {
    const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })

    for (const status of ['valid', 'expiring', 'expired', 'missing'] as const) {
        it(`shows readable text for ${status}`, () => {
            const wrapper = mount(CertificateStatusChip, {
                props: { status, testId: `chip-${status}` },
                global: { plugins: [i18n] },
            })
            const expected = en.contractors.certificate_status[status]
            expect(wrapper.text()).toContain(expected)
        })
    }
})