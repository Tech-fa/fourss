import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import SubmitWorkerConcern from './submit.vue'
import { createConcern } from './endpoints'

vi.mock('./endpoints', () => ({
    createConcern: vi.fn(),
}))

vi.mock('@/components/sites/SiteAreaSelect.vue', () => ({
    default: {
        name: 'SiteAreaSelect',
        template: '<div data-testid="site-area-stub" />',
    },
}))

describe('submit worker concern form at 375px', () => {
    beforeEach(() => {
        vi.mocked(createConcern).mockResolvedValue({ id: 'wc-1', reference: 'C-2026-0001' })
    })

    it('labels every control, warns on anonymous, and fits 375px width', async () => {
        const pinia = createPinia()
        setActivePinia(pinia)
        const wrapper = mount(SubmitWorkerConcern, {
            global: { plugins: [pinia, i18n] },
            attachTo: document.body,
        })
        await flushPromises()

        const root = wrapper.get('[test-id="concern-submit-page"]')
        expect(root.classes()).toContain('max-w-[375px]')

        const labels = wrapper.findAll('label')
        expect(labels.length).toBeGreaterThanOrEqual(5)
        for (const label of labels) {
            expect(label.text().trim().length).toBeGreaterThan(0)
        }

        const anonymous = wrapper.get('#concern-anonymous')
        await anonymous.setValue(true)
        await flushPromises()
        expect(wrapper.get('[test-id="concern-anonymous-warning"]').text()).toContain(
            'cannot be recovered'
        )

        const el = root.element as HTMLElement
        expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1)

        wrapper.unmount()
    })
})