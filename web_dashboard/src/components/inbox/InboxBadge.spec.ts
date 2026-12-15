import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import InboxBadge from './InboxBadge.vue'
import { apiGet } from '@/util/api'

vi.mock('@/util/api', () => ({
    apiGet: vi.fn()
}))

describe('InboxBadge (AC-5)', () => {
    beforeEach(() => {
        const pinia = createPinia()
        setActivePinia(pinia)
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
        vi.mocked(apiGet).mockReset()
    })

    it('shows the overdue count from GET /inbox/summary', async () => {
        vi.mocked(apiGet).mockResolvedValue({ total: 4, overdue: 2, dueSoon: 1 })
        const pinia = createPinia()
        const wrapper = mount(InboxBadge, {
            global: { plugins: [pinia, i18n] },
            props: { refreshMs: 60_000 }
        })
        await flushPromises()

        expect(apiGet).toHaveBeenCalledWith('/inbox/summary', expect.anything())
        const badge = wrapper.find('[data-testid="inbox-overdue-badge"]')
        expect(badge.exists()).toBe(true)
        expect(badge.text()).toBe('2')
        wrapper.unmount()
    })

    it('hides the badge when overdue is zero', async () => {
        vi.mocked(apiGet).mockResolvedValue({ total: 0, overdue: 0, dueSoon: 0 })
        const pinia = createPinia()
        const wrapper = mount(InboxBadge, {
            global: { plugins: [pinia, i18n] }
        })
        await flushPromises()
        expect(wrapper.find('[data-testid="inbox-overdue-badge"]').exists()).toBe(false)
        wrapper.unmount()
    })
})