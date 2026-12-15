import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import ClausePicker from './ClausePicker.vue'
import ClauseTree from '../standards/ClauseTree.vue'
import * as standardsEndpoints from '../standards/endpoints'

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        state: { token: 't' },
        renewToken: vi.fn(),
    }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

const clauses = [
    {
        id: 'c6',
        parentId: null,
        number: '6',
        title: 'Planning',
        kind: 'clause',
        sortOrder: 1,
        depth: 0,
        guidance: null,
        applicable: true,
    },
    {
        id: 'c612',
        parentId: 'c6',
        number: '6.1.2',
        title: 'Hazard identification',
        kind: 'clause',
        sortOrder: 2,
        depth: 1,
        guidance: null,
        applicable: true,
    },
]

describe('ClausePicker (AC-7)', () => {
    it('loads versions and clauses; search filters via ClauseTree', async () => {
        vi.spyOn(standardsEndpoints, 'fetchStandardsLibrary').mockResolvedValue([
            {
                id: 'std-1',
                key: 'iso-45001',
                name: 'ISO 45001',
                shortName: 'ISO 45001',
                family: null,
                versions: [{ id: 'ver-1', key: '2018', label: '2018', year: 2018, status: 'current' }],
            },
        ])
        vi.spyOn(standardsEndpoints, 'fetchVersionClauses').mockResolvedValue(clauses)
        const onSubmit = vi.fn()
        const wrapper = mount(ClausePicker, {
            props: { onSubmit },
            global: { plugins: [i18n] },
        })
        await flushPromises()
        expect(wrapper.find('[test-id="clause-picker-version-select"]').exists()).toBe(true)
        expect(wrapper.text()).toContain('6.1.2')
        await wrapper.findComponent(ClauseTree).vm.$emit('select', 'c612')
        await wrapper.get('[test-id="clause-picker-submit"]').trigger('click')
        expect(onSubmit).toHaveBeenCalledWith({ clauseIds: ['c612'], note: undefined })
    })
})