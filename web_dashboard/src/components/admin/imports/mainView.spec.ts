import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'
import i18n from '@/i18n'
import MainView from './mainView.vue'
import PreviewTable from './preview-table.vue'
import { previewHasErrorsFirst } from './preview-lines'
import * as endpoints from './endpoints'

vi.mock('./endpoints', () => ({
    fetchImportKinds: vi.fn(),
    downloadImportTemplate: vi.fn(),
    previewImportFile: vi.fn(),
    commitImportBatch: vi.fn(),
    discardImportBatch: vi.fn()
}))

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({
        hasPermissions: () => true,
        state: { token: 'Bearer test' }
    })
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() })
}))

const kindsFixture = {
    kinds: [
        {
            kind: 'people',
            labelKey: 'imports.kinds.people',
            permission: { subject: 'users', actions: ['create', 'update'] },
            columns: [{ name: 'email', required: true, description: 'Work email' }]
        },
        {
            kind: 'sites',
            labelKey: 'imports.kinds.sites',
            permission: { subject: 'sites', actions: ['create', 'update'] },
            columns: [{ name: 'name', required: true, description: 'Site name' }]
        }
    ]
}

describe('imports mainView (AC-8)', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        vi.mocked(endpoints.fetchImportKinds).mockReset()
        vi.mocked(endpoints.fetchImportKinds).mockResolvedValue(kindsFixture)
    })

    it('preselects kind from ?kind=people query', async () => {
        const router = createRouter({
            history: createWebHistory(),
            routes: [{ path: '/admin/imports', component: MainView }]
        })
        await router.push('/admin/imports?kind=people')

        const wrapper = mount(MainView, {
            global: { plugins: [i18n, router] }
        })
        await flushPromises()
        expect(wrapper.text()).toContain('People')
    })

    it('lists error rows first with translated messages and disables commit', async () => {
        const rows = [
            {
                row: 2,
                data: { email: 'good@example.com' },
                errors: []
            },
            {
                row: 1,
                data: { email: 'bad' },
                errors: [{ column: 'email', code: 'IMPORT_014' }]
            }
        ]
        expect(previewHasErrorsFirst(rows)).toBe(true)

        const table = mount(PreviewTable, {
            props: { rows },
            global: { plugins: [i18n] }
        })
        const text = table.text()
        expect(text.indexOf('Invalid email address')).toBeLessThan(text.indexOf('No issues'))
        expect(text).toContain('email')

        const router = createRouter({
            history: createWebHistory(),
            routes: [{ path: '/admin/imports', component: MainView }]
        })
        await router.push('/admin/imports')

        const wrapper = mount(MainView, {
            global: { plugins: [i18n, router] }
        })
        await flushPromises()
        ;(wrapper.vm as any).batch = {
            id: 'b1',
            kind: 'people',
            status: 'preview',
            fileName: 'people.csv',
            rowCount: 2,
            errorCount: 1,
            rows,
            summary: null,
            createdById: 'u1',
            createdAt: 1,
            committedAt: null,
            expiresAt: 2
        }
        await wrapper.vm.$nextTick()
        const commit = wrapper.find('[test-id="import-commit-button"]')
        expect(commit.classes()).toContain('pointer-events-none')
    })
})