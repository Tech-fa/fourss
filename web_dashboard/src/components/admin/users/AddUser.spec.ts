import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import * as jobRoleEndpoints from '@/components/job-roles/endpoints'
import * as siteEndpoints from '@/components/sites/endpoints'
import * as orgEndpoints from '@/components/common/endpoints'
import { apiGet, apiPut } from '@/util/api'
import AddUser from './AddUser.vue'

const { push } = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('vue-router', () => ({
    useRouter: () => ({ push }),
    useRoute: () => ({ params: { userId: 'user-1' }, query: {} }),
}))

vi.mock('@/util/api', () => ({
    apiGet: vi.fn(),
    apiPost: vi.fn(),
    apiPut: vi.fn(),
}))

vi.mock('@/components/sites/endpoints', async (importOriginal) => {
    const actual = await importOriginal<typeof siteEndpoints>()
    return { ...actual, getSiteOptions: vi.fn() }
})

vi.mock('@/components/job-roles/endpoints', async (importOriginal) => {
    const actual = await importOriginal<typeof jobRoleEndpoints>()
    return { ...actual, getJobRoles: vi.fn() }
})

vi.mock('@/components/common/endpoints', async (importOriginal) => {
    const actual = await importOriginal<typeof orgEndpoints>()
    return { ...actual, getOrgUnits: vi.fn() }
})

describe('AddUser organization (AC-10)', () => {
    let pinia: ReturnType<typeof createPinia>

    beforeEach(() => {
        push.mockClear()
        pinia = createPinia()
        setActivePinia(pinia)
        const auth = useAuthStore()
        auth.state.userDetails = { id: 'admin-1', teams: [], permissions: [] }

        vi.mocked(orgEndpoints.getOrgUnits).mockResolvedValue([])
        vi.mocked(siteEndpoints.getSiteOptions).mockResolvedValue([
            { id: 'site-1', name: 'North Plant', code: 'NP', areas: [] },
        ])
        vi.mocked(jobRoleEndpoints.getJobRoles).mockResolvedValue({
            data: [
                {
                    id: 'role-1',
                    name: 'Welder',
                    description: null,
                    active: true,
                    category: 'worker',
                    createdAt: 0,
                    updatedAt: 0,
                },
            ],
            currentPage: 1,
            totalCount: 1,
            perPage: 500,
        })
        vi.mocked(apiGet).mockImplementation(async (path: string) => {
            if (path === '/permissions/roles') {
                return [{ id: 1, name: 'Admin' }]
            }
            if (path === '/users') return []
            if (path === '/users/user-1') {
                return {
                    id: 'user-1',
                    fname: 'Pat',
                    lname: 'Lee',
                    email: 'pat@example.com',
                    phone: '4165550100',
                    isActive: true,
                    isTopManagement: false,
                    verifiedAt: null,
                    teamMemberships: [{ roleId: 1, role: { id: 1, name: 'Admin' } }],
                }
            }
            throw new Error(`unexpected GET ${path}`)
        })
        vi.mocked(apiPut).mockResolvedValue({ id: 'user-1' })
    })

    it('shows the organization section and saves primary site, manager and job roles', async () => {
        const wrapper = mount(AddUser, {
            global: { plugins: [pinia, i18n] },
        })
        await flushPromises()
        await flushPromises()

        expect(wrapper.find('[test-id="organization-section"]').exists()).toBe(true)
        expect(wrapper.text()).toContain('Primary site')
        expect(wrapper.text()).toContain('Manager')
        expect(wrapper.text()).toContain('Job roles')

        type AddUserVm = {
            selectedPrimarySite: { id: string; name: string; code: string | null } | null
            selectedManager: { id: string; fname: string; lname: string } | null
            selectedJobRoles: { id: string; name: string }[]
            submitForm: (values: Record<string, string>) => Promise<void>
        }
        const vm = wrapper.vm as unknown as AddUserVm
        vm.selectedPrimarySite = { id: 'site-1', name: 'North Plant', code: 'NP' }
        vm.selectedManager = { id: 'mgr-1', fname: 'Alex', lname: 'Kim' }
        vm.selectedJobRoles = [{ id: 'role-1', name: 'Welder' }]

        await vm.submitForm({
            fname: 'Pat',
            lname: 'Lee',
            email: 'pat@example.com',
            phone: '4165550100',
        })
        await flushPromises()

        const orgPut = vi.mocked(apiPut).mock.calls.find((call) => call[0] === '/users/user-1/organization')
        expect(orgPut).toBeDefined()
        expect(orgPut![1]).toEqual({
            primarySiteId: 'site-1',
            managerId: 'mgr-1',
            jobRoleIds: ['role-1'],
        })
    })
})