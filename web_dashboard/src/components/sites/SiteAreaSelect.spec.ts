import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import i18n from '@/i18n'
import Select2 from '@/components/Select2.vue'
import SiteAreaSelect from './SiteAreaSelect.vue'
import * as endpoints from './endpoints'

const sitesFixture = [
    {
        id: 's1',
        name: 'North Plant',
        code: 'NP',
        areas: [
            { id: 'a1', name: 'Floor 1' },
            { id: 'a2', name: 'Floor 2' },
        ],
    },
]

vi.mock('./endpoints', async (importOriginal) => {
    const actual = await importOriginal<typeof endpoints>()
    return {
        ...actual,
        getSiteOptions: vi.fn(async () => sitesFixture),
    }
})

describe('SiteAreaSelect (AC-10)', () => {
    beforeEach(() => {
        vi.mocked(endpoints.getSiteOptions).mockResolvedValue(sitesFixture)
    })

    it('shows labels on site and area selects', async () => {
        const wrapper = mount(SiteAreaSelect, {
            global: { plugins: [createPinia(), i18n] },
        })
        await flushPromises()
        expect(wrapper.text()).toContain('Site')
        expect(wrapper.text()).toContain('Area')
    })

    it('lists only the selected site active areas', async () => {
        const wrapper = mount(SiteAreaSelect, {
            props: { siteId: 's1' },
            global: { plugins: [createPinia(), i18n] },
        })
        await flushPromises()
        const selects = wrapper.findAllComponents(Select2)
        expect(selects).toHaveLength(2)
        expect(selects[1]!.props('values')).toHaveLength(2)
    })

    it('clears area when the site changes', async () => {
        const wrapper = mount(SiteAreaSelect, {
            props: { siteId: 's1', siteAreaId: 'a1', 'onUpdate:siteId': vi.fn(), 'onUpdate:siteAreaId': vi.fn() },
            global: { plugins: [createPinia(), i18n] },
        })
        await flushPromises()
        await wrapper.setProps({ siteId: null })
        expect(wrapper.emitted('update:siteAreaId')?.some((e) => e[0] === null)).toBe(true)
    })
})