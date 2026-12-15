import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import type { InboxItem } from './endpoints'
import Inbox from './inbox.vue'
import { apiGet } from '@/util/api'

vi.mock('@/util/api', () => ({
    apiGet: vi.fn()
}))

const sampleItems: InboxItem[] = [
    {
        type: 'action',
        kind: 'action',
        labelKey: 'inbox.sources.action',
        id: 'old-overdue',
        title: 'Ten days overdue',
        context: 'Parent A',
        route: '/tasks/immediate-actions/old-overdue',
        dueDate: Date.parse('2020-01-01'),
        status: 'open',
        createdAt: 1,
        urgency: 'overdue'
    },
    {
        type: 'document_approval',
        kind: 'approval',
        labelKey: 'inbox.sources.document_approval',
        id: 'due-soon',
        title: 'Due soon approval',
        context: 'Policy',
        route: '/plan/documents/due-soon',
        dueDate: Date.now() + 86_400_000,
        status: 'ready_for_approval',
        createdAt: 2,
        urgency: 'due_soon'
    }
]

describe('Inbox page (AC-5)', () => {
    beforeEach(() => {
        vi.mocked(apiGet).mockReset()
        vi.mocked(apiGet).mockResolvedValue({ items: sampleItems })
    })

    it('renders items with urgency chips and row links', async () => {
        const pinia = createPinia()
        setActivePinia(pinia)
        const wrapper = mount(Inbox, {
            global: {
                plugins: [pinia, i18n],
                stubs: { RouterLink: { template: '<a><slot /></a>', props: ['to'] } }
            }
        })
        await flushPromises()

        expect(wrapper.text()).toContain('Ten days overdue')
        expect(wrapper.text()).toContain('Overdue')
        expect(wrapper.find('[data-testid="inbox-item-old-overdue"]').exists()).toBe(true)

        const links = wrapper.findAll('a')
        expect(links.some((link) => link.text().includes('Ten days overdue'))).toBe(true)
        wrapper.unmount()
    })

    it('reloads with kind and due filters when chips are clicked', async () => {
        const pinia = createPinia()
        setActivePinia(pinia)
        const wrapper = mount(Inbox, {
            global: {
                plugins: [pinia, i18n],
                stubs: { RouterLink: { template: '<a><slot /></a>' } }
            }
        })
        await flushPromises()
        expect(apiGet).toHaveBeenCalledWith('/inbox', expect.anything(), { days_soon: 3 })

        await wrapper.find('[data-testid="inbox-kind-approval"]').trigger('click')
        await flushPromises()
        expect(apiGet).toHaveBeenLastCalledWith('/inbox', expect.anything(), {
            days_soon: 3,
            kind: 'approval'
        })

        await wrapper.find('[data-testid="inbox-due-overdue"]').trigger('click')
        await flushPromises()
        expect(apiGet).toHaveBeenLastCalledWith('/inbox', expect.anything(), {
            days_soon: 3,
            kind: 'approval',
            due: 'overdue'
        })
        wrapper.unmount()
    })
})