<template>
    <div id="hours-worked-main" class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <div class="flex flex-wrap items-center gap-4">
                <Can subject="hours_worked" :actions="['create', 'update']">
                    <AppButton
                        buttonStyle="secondary"
                        type="button"
                        test-id="hours-worked-import-link"
                        href="/admin/imports?kind=hours_worked"
                    >
                        {{ t('hours_worked.main.import_button') }}
                    </AppButton>
                </Can>
                <Can subject="hours_worked" :actions="['read']">
                    <ExportButton
                        endpoint="hours-worked/export"
                        :formats="['xlsx']"
                        filename-base="hours-worked"
                        :filter-params="exportFilters"
                        test-id="hours-worked-export-button"
                    />
                </Can>
            </div>
        </BreadCrums>

        <main id="main-content" class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <div class="flex items-end gap-4 max-w-xs">
                <label class="text-sm font-medium text-neutral-700" for="hours-year-select">
                    {{ t('hours_worked.main.year_label') }}
                </label>
                <Select2
                    id="hours-year-select"
                    v-model="selectedYear"
                    :values="yearOptions"
                    :display="(y: number) => String(y)"
                    :placeholder="t('hours_worked.main.year_label')"
                    test-id="hours-worked-year-select"
                />
            </div>

            <div v-if="loading" class="text-neutral-600 text-sm" test-id="hours-worked-loading">
                {{ t('common.loading') }}
            </div>

            <div v-else class="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
                <table class="min-w-full text-sm" test-id="hours-worked-grid">
                    <thead class="bg-neutral-50">
                        <tr>
                            <th scope="col" class="px-3 py-2 text-left font-medium">
                                {{ t('hours_worked.main.col_site') }}
                            </th>
                            <th
                                v-for="month in months"
                                :key="month.period"
                                scope="col"
                                class="px-2 py-2 text-right font-medium whitespace-nowrap"
                            >
                                {{ month.label }}
                            </th>
                            <th scope="col" class="px-3 py-2 text-right font-semibold">
                                {{ t('hours_worked.main.col_row_total') }}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="site in gridSites"
                            :key="site.id"
                            class="border-t border-neutral-100"
                        >
                            <th scope="row" class="px-3 py-2 text-left font-normal">
                                {{ site.name }}
                            </th>
                            <td
                                v-for="month in months"
                                :key="`${site.id}-${month.period}`"
                                class="px-2 py-2 text-right align-top"
                                :class="cellClass(site, month.period)"
                                :test-id="`hours-cell-${site.id}-${month.period}`"
                            >
                                <button
                                    v-if="siteActiveInMonth(site, month.period)"
                                    type="button"
                                    class="text-left w-full hover:underline"
                                    :aria-label="cellAria(site, month.period)"
                                    @click="openCell(site, month.period)"
                                >
                                    <span test-id="hours-cell-employee">{{
                                        formatCell(site.id, month.period, 'employee')
                                    }}</span>
                                    /
                                    <span test-id="hours-cell-contractor">{{
                                        formatCell(site.id, month.period, 'contractor')
                                    }}</span>
                                </button>
                                <span v-else class="text-neutral-300">—</span>
                            </td>
                            <td class="px-3 py-2 text-right font-medium" test-id="hours-row-total">
                                {{ formatHours(rowTotal(site.id)) }}
                            </td>
                        </tr>
                        <tr class="border-t-2 border-neutral-200 bg-neutral-50 font-semibold">
                            <th scope="row" class="px-3 py-2 text-left">
                                {{ t('hours_worked.main.col_column_total') }}
                            </th>
                            <td
                                v-for="month in months"
                                :key="`total-${month.period}`"
                                class="px-2 py-2 text-right"
                                test-id="hours-column-total"
                            >
                                {{ formatHours(columnTotal(month.period)) }}
                            </td>
                            <td class="px-3 py-2 text-right" test-id="hours-grand-total">
                                {{ formatHours(summary?.overall.totalHours ?? 0) }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '../breadCrums.vue'
import Select2 from '../Select2.vue'
import ExportButton from '../common/ExportButton.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import HoursDialog from './hours-dialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useDialog } from '@/stores/dialog'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getSites, type Site } from '../sites/endpoints'
import {
    createHoursWorked,
    getHoursWorkedSummary,
    listHoursWorked,
    updateHoursWorked,
    HOURS_WORKED_ERROR_I18N_PREFIX,
    type HoursWorkedEntry,
    type HoursWorkedSummary,
} from './endpoints'

const { t, locale } = useI18n()
const authStore = useAuthStore()
const dialog = useDialog()
const toast = useToast()

const loading = ref(true)
const selectedYear = ref(2026)
const sites = ref<Site[]>([])
const entries = ref<HoursWorkedEntry[]>([])
const summary = ref<HoursWorkedSummary | null>(null)

const yearOptions = computed(() => {
    const current = new Date().getFullYear()
    return Array.from({ length: 6 }, (_, i) => current - 2 + i)
})

const months = computed(() =>
    Array.from({ length: 12 }, (_, index) => {
        const month = String(index + 1).padStart(2, '0')
        const period = `${selectedYear.value}-${month}`
        const label = new Date(`${period}-01T12:00:00`).toLocaleString(locale.value, {
            month: 'short',
        })
        return { period, label }
    }),
)

const periodFrom = computed(() => `${selectedYear.value}-01`)
const periodTo = computed(() => `${selectedYear.value}-12`)

const exportFilters = computed(() => ({
    from: periodFrom.value,
    to: periodTo.value,
}))

const crumbs = computed(() => [
    {
        name: t('hours_worked.main.title'),
        path: '/organization/hours-worked',
        icon: 'fa-solid fa-clock',
    },
])

const entryIndex = computed(() => {
    const map = new Map<string, HoursWorkedEntry>()
    for (const entry of entries.value) {
        map.set(`${entry.siteId}:${entry.period}`, entry)
    }
    return map
})

const gridSites = computed(() =>
    sites.value.filter((site) =>
        months.value.some((m) => siteActiveInMonth(site, m.period)),
    ),
)

function siteActiveInMonth(site: Site, period: string): boolean {
    const [y, m] = period.split('-').map(Number)
    const monthStart = Date.UTC(y, m - 1, 1)
    const monthEnd = Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 1)
    const from = site.activeFrom ?? Number.NEGATIVE_INFINITY
    const to = site.activeTo ?? Number.POSITIVE_INFINITY
    return from < monthEnd && to >= monthStart
}

function cellClass(site: Site, period: string) {
    if (!siteActiveInMonth(site, period)) return ''
    const entry = entryIndex.value.get(`${site.id}:${period}`)
    if (!entry) return 'bg-amber-50 ring-1 ring-inset ring-amber-200'
    return ''
}

function formatHours(value: number) {
    return value.toLocaleString(locale.value, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })
}

function formatCell(siteId: string, period: string, kind: 'employee' | 'contractor') {
    const entry = entryIndex.value.get(`${siteId}:${period}`)
    if (!entry) return '—'
    const value = kind === 'employee' ? entry.employeeHours : entry.contractorHours
    return formatHours(value)
}

function rowTotal(siteId: string) {
    let total = 0
    for (const month of months.value) {
        const entry = entryIndex.value.get(`${siteId}:${month.period}`)
        if (entry) total += entry.totalHours
    }
    return Math.round(total * 100) / 100
}

function columnTotal(period: string) {
    return summary.value?.byMonth[period]?.totalHours ?? 0
}

function cellAria(site: Site, period: string) {
    return t('hours_worked.main.cell_aria', { site: site.name, period })
}

async function loadData() {
    loading.value = true
    try {
        const siteResponse = await getSites(authStore, { page: 1, perPage: 500 })
        sites.value = siteResponse.data ?? []
        const list = await listHoursWorked(authStore, {
            from: periodFrom.value,
            to: periodTo.value,
            page: 1,
            perPage: 5000,
        })
        entries.value = list.data ?? []
        summary.value = await getHoursWorkedSummary(authStore, {
            from: periodFrom.value,
            to: periodTo.value,
        })
    } catch (error) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error, t, HOURS_WORKED_ERROR_I18N_PREFIX),
            'error',
        )
    } finally {
        loading.value = false
    }
}

function openCell(site: Site, period: string) {
    const existing = entryIndex.value.get(`${site.id}:${period}`)
    const isEdit = !!existing
    dialog.openDialog(
        HoursDialog,
        {
            siteLabel: site.name,
            period,
            isEditMode: isEdit,
            initialData: existing
                ? {
                      employeeHours: existing.employeeHours,
                      contractorHours: existing.contractorHours,
                      note: existing.note,
                  }
                : undefined,
            onClose: () => dialog.closeDialog(),
            onSubmit: async (values: {
                employeeHours: string
                contractorHours: string
                note?: string | null
            }) => {
                try {
                    if (isEdit && existing) {
                        await updateHoursWorked(authStore, existing.id, values)
                    } else {
                        await createHoursWorked(authStore, {
                            siteId: site.id,
                            period,
                            ...values,
                        })
                    }
                    dialog.closeDialog()
                    await loadData()
                    toast.showToast(t('common.success'), t('hours_worked.main.saved'), 'success')
                } catch (error) {
                    toast.showToast(
                        t('common.error'),
                        formatApiErrorMessage(error, t, HOURS_WORKED_ERROR_I18N_PREFIX),
                        'error',
                    )
                }
            },
        },
    )
}

onMounted(() => loadData())
watch(selectedYear, () => loadData())
</script>