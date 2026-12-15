import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import HoursWorkedMain from './main.vue'
import en from '@/locales/en.json'
import type { Site } from '../sites/endpoints'

const siteActive: Site = {
    id: 'site-1',
    name: 'Plant A',
    code: 'PA',
    type: 'plant',
    addressLine1: null,
    addressLine2: null,
    city: null,
    province: 'ON',
    postalCode: null,
    country: 'CA',
    timeZone: 'America/Toronto',
    activeFrom: Date.UTC(2020, 0, 1),
    activeTo: null,
    ownerUserId: null,
    isMainOffice: false,
    createdAt: 0,
    updatedAt: 0,
}

vi.mock('../sites/endpoints', () => ({
    getSites: vi.fn(async () => ({ data: [siteActive], totalCount: 1, currentPage: 1, perPage: 500 })),
}))

vi.mock('./endpoints', () => ({
    listHoursWorked: vi.fn(async () => ({
        data: [
            {
                id: 'h1',
                siteId: 'site-1',
                period: '2026-01',
                employeeHours: 100,
                contractorHours: 0,
                totalHours: 100,
                source: 'manual',
            },
        ],
        totalCount: 1,
        currentPage: 1,
        perPage: 5000,
    })),
    getHoursWorkedSummary: vi.fn(async () => ({
        overall: { employeeHours: 100, contractorHours: 0, totalHours: 100 },
        bySite: {
            'site-1': { employeeHours: 100, contractorHours: 0, totalHours: 100 },
        },
        byMonth: {
            '2026-01': { employeeHours: 100, contractorHours: 0, totalHours: 100 },
            '2026-03': { employeeHours: 0, contractorHours: 0, totalHours: 0 },
        },
        bySiteMonth: {
            'site-1': {
                '2026-01': { employeeHours: 100, contractorHours: 0, totalHours: 100 },
            },
        },
    })),
    createHoursWorked: vi.fn(),
    updateHoursWorked: vi.fn(),
    deleteHoursWorked: vi.fn(),
    HOURS_WORKED_ERROR_I18N_PREFIX: 'errors.hours_worked',
}))

vi.mock('@/stores/auth', () => ({
    useAuthStore: () => ({ hasPermissions: () => true }),
}))

vi.mock('@/stores/notification', () => ({
    useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('@/stores/dialog', () => ({
    useDialog: () => ({ openDialog: vi.fn(), closeDialog: vi.fn() }),
}))

describe('hours worked grid (AC-5)', () => {
    it('highlights March without an entry, shows totals, labelled dialog fields, export xlsx', async () => {
        const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
        const wrapper = mount(HoursWorkedMain, {
            global: {
                plugins: [i18n],
                stubs: {
                    BreadCrums: { template: '<div><slot /></div>' },
                    Select2: {
                        template: '<div test-id="hours-worked-year-select" />',
                        props: ['modelValue', 'values'],
                    },
                    ExportButton: {
                        props: ['endpoint', 'formats'],
                        template:
                            '<button test-id="hours-worked-export-button">{{ endpoint }}:{{ formats?.join(",") }}</button>',
                    },
                    Can: { template: '<div><slot /></div>' },
                    AppButton: true,
                },
            },
        })
        await flushPromises()
        await wrapper.vm.$nextTick()

        const marchCell = wrapper.find('[test-id="hours-cell-site-1-2026-03"]')
        expect(marchCell.classes()).toContain('bg-amber-50')
        expect(wrapper.find('[test-id="hours-grand-total"]').text()).toContain('100.00')

        const exportBtn = wrapper.find('[test-id="hours-worked-export-button"]')
        expect(exportBtn.exists()).toBe(true)
        expect(exportBtn.text()).toContain('hours-worked/export')
        expect(exportBtn.text()).toContain('xlsx')

        const dialog = await import('./hours-dialog.vue')
        const dialogWrapper = mount(dialog.default, {
            global: {
                plugins: [i18n],
                stubs: { Form: { template: '<form><slot /></form>' }, AppButton: true },
            },
            props: {
                siteLabel: 'Plant A',
                period: '2026-03',
                onClose: () => undefined,
                onSubmit: async () => undefined,
            },
        })
        expect(dialogWrapper.find('[test-id="hours-dialog-employee-hours"]').exists()).toBe(true)
        expect(dialogWrapper.find('[test-id="hours-dialog-contractor-hours"]').exists()).toBe(true)
        const employeeInput = dialogWrapper.find('[test-id="hours-dialog-employee-hours"]')
        expect(employeeInput.attributes('step')).toBe('0.01')
    })
})