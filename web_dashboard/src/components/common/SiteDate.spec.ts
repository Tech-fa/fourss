import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import SiteDate from './SiteDate.vue'

describe('SiteDate', () => {
    it('shows Vancouver local date for a site-linked instant', () => {
        const ms = new Date('2027-01-01T05:00:00Z').getTime()
        const wrapper = mount(SiteDate, {
            props: { timestampMs: ms, timeZone: 'America/Vancouver' },
            global: { plugins: [i18n] },
        })
        const text = wrapper.get('time').text()
        expect(text).toContain('December')
        expect(text).toContain('2026')
    })

    it('uses Toronto when no site zone is passed', () => {
        const ms = new Date('2027-01-01T05:00:00Z').getTime()
        const wrapper = mount(SiteDate, {
            props: { timestampMs: ms },
            global: { plugins: [i18n] },
        })
        expect(wrapper.get('time').text()).toContain('January')
    })
})