<template>
    <div class="space-y-6" test-id="program-coverage">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div class="space-y-2 flex-1 max-w-md">
                <label class="block text-sm font-medium" for="coverage-standard-version">
                    {{ t('audit.coverage.standard_version_label') }}
                </label>
                <Select2
                    id="coverage-standard-version"
                    v-model="selectedVersion"
                    :values="versionOptions"
                    :display="versionLabel"
                    :placeholder="t('audit.coverage.standard_version_placeholder')"
                    test-id="coverage-standard-version-select"
                />
            </div>
            <AppButton
                type="button"
                button-style="secondary"
                :loading="loading"
                :disabled="!selectedVersion"
                @click="loadCoverage"
                test-id="coverage-refresh-button"
            >
                <i class="fa-solid fa-rotate-right mr-2" aria-hidden="true"></i>
                {{ t('common.reload') }}
            </AppButton>
        </div>

        <div v-if="loading" class="flex justify-center py-12">
            <Spinner width="5" />
        </div>

        <p v-else-if="!selectedVersion" class="text-sm text-neutral-500">
            {{ t('audit.coverage.pick_version') }}
        </p>

        <template v-else-if="coverage">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4" test-id="coverage-summary">
                <div class="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                    <h3 class="text-sm font-medium text-neutral-700 mb-1">
                        {{ t('audit.coverage.summary_clauses_title') }}
                    </h3>
                    <p class="text-2xl font-semibold text-neutral-900">
                        {{ coverage.summary.applicableLeafClausesAuditedInCycle }}
                        <span class="text-base font-normal text-neutral-500">
                            / {{ coverage.summary.applicableLeafClauses }}
                        </span>
                    </p>
                    <p class="text-sm text-neutral-600 mt-1">
                        {{
                            t('audit.coverage.summary_clauses_percent', {
                                percent: coverage.summary.applicableLeafClauseAuditedPercent
                            })
                        }}
                    </p>
                </div>
                <div class="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                    <h3 class="text-sm font-medium text-neutral-700 mb-1">
                        {{ t('audit.coverage.summary_sites_title') }}
                    </h3>
                    <p class="text-2xl font-semibold text-neutral-900">
                        {{ coverage.summary.sitesAuditedAtLeastOnceInCycle }}
                        <span class="text-base font-normal text-neutral-500">
                            / {{ coverage.summary.activeSites }}
                        </span>
                    </p>
                    <p class="text-sm text-neutral-600 mt-1">
                        {{
                            t('audit.coverage.summary_sites_percent', {
                                percent: coverage.summary.siteAuditedPercent
                            })
                        }}
                    </p>
                </div>
            </div>

            <CoverageGrid
                :title="t('audit.coverage.section_clauses')"
                :years="coverage.years"
                :rows="coverage.clauseRows"
                test-id="coverage-clauses-grid"
            />
            <CoverageGrid
                :title="t('audit.coverage.section_sites')"
                :years="coverage.years"
                :rows="coverage.siteRows"
                test-id="coverage-sites-grid"
            />
            <CoverageGrid
                :title="t('audit.coverage.section_processes')"
                :years="coverage.years"
                :rows="coverage.processRows"
                test-id="coverage-processes-grid"
            />
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, defineComponent, h } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '../Select2.vue'
import AppButton from '../AppButton.vue'
import Spinner from '../Spinner.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { fetchStandardsLibrary, type LibraryStandard } from '../standards/endpoints'
import {
    getAuditProgramCoverage,
    type AuditCoverageRow,
    type AuditProgramCoverageResponse,
    type CoverageCellStatus
} from './endpoints'
import { coverageCellPresentation } from './program-coverage-cells'

const props = defineProps<{
    programId: string
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(false)
const library = ref<LibraryStandard[]>([])
const selectedVersion = ref<{ id: string; name: string }>()
const coverage = ref<AuditProgramCoverageResponse>()

const versionOptions = computed(() => {
    const options: { id: string; name: string }[] = []
    for (const standard of library.value) {
        for (const version of standard.versions || []) {
            options.push({
                id: version.id,
                name: `${standard.name} — ${version.label || version.year}`
            })
        }
    }
    return options
})

const versionLabel = (item?: { name?: string }) => item?.name || ''

const loadLibrary = async () => {
    try {
        library.value = (await fetchStandardsLibrary(authStore)) || []
        if (!selectedVersion.value && versionOptions.value.length) {
            selectedVersion.value = versionOptions.value[0]
        }
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.audit') ||
                t('audit.coverage.toast_library_failed'),
            'error'
        )
    }
}

const loadCoverage = async () => {
    const versionId = selectedVersion.value?.id
    if (!versionId) return
    loading.value = true
    try {
        coverage.value = await getAuditProgramCoverage(props.programId, versionId, authStore)
    } catch (error: any) {
        coverage.value = undefined
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.audit') ||
                t('audit.coverage.toast_load_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

watch(selectedVersion, (v) => {
    if (v?.id) void loadCoverage()
})

onMounted(async () => {
    await loadLibrary()
})

const CoverageGrid = defineComponent({
    name: 'CoverageGrid',
    props: {
        title: { type: String, required: true },
        years: { type: Array as () => number[], required: true },
        rows: { type: Array as () => AuditCoverageRow[], required: true },
        testId: { type: String, default: '' }
    },
    setup(gridProps) {
        const { t: gridT } = useI18n()
        const depthForRow = (row: AuditCoverageRow, rows: AuditCoverageRow[]) => {
            let depth = 0
            let parentKey = row.parentKey
            while (parentKey) {
                depth += 1
                parentKey = rows.find((r) => r.key === parentKey)?.parentKey ?? null
            }
            return depth
        }
        return () =>
            h('section', { class: 'border rounded-lg p-4 bg-white', 'test-id': gridProps.testId }, [
                h('h3', { class: 'text-base font-medium mb-3' }, gridProps.title),
                h('div', { class: 'overflow-x-auto' }, [
                    h('table', { class: 'min-w-full text-sm border-collapse' }, [
                        h('thead', [
                            h('tr', { class: 'border-b border-neutral-200' }, [
                                h(
                                    'th',
                                    {
                                        scope: 'col',
                                        class: 'text-left py-2 pr-4 font-medium text-neutral-700 min-w-48 sticky left-0 bg-white'
                                    },
                                    gridT('audit.coverage.col_row')
                                ),
                                ...gridProps.years.map((year) =>
                                    h(
                                        'th',
                                        {
                                            scope: 'col',
                                            class: 'text-center py-2 px-2 font-medium text-neutral-700 min-w-24'
                                        },
                                        String(year)
                                    )
                                )
                            ])
                        ]),
                        h(
                            'tbody',
                            gridProps.rows.map((row) =>
                                h('tr', { key: row.key, class: 'border-b border-neutral-100' }, [
                                    h(
                                        'th',
                                        {
                                            scope: 'row',
                                            class: 'text-left py-2 pr-4 font-normal text-neutral-900 sticky left-0 bg-white',
                                            style: { paddingLeft: `${8 + depthForRow(row, gridProps.rows) * 12}px` }
                                        },
                                        row.label
                                    ),
                                    ...gridProps.years.map((year) => {
                                        const status =
                                            row.cells[year] ?? row.cells[String(year) as unknown as number] ?? 'not_covered'
                                        const pres = coverageCellPresentation(status as CoverageCellStatus, gridT)
                                        return h(
                                            'td',
                                            { class: 'py-2 px-1 text-center align-middle' },
                                            h(
                                                'span',
                                                {
                                                    class: `inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium ${pres.className}`,
                                                    role: 'img',
                                                    'aria-label': `${row.label}, ${year}: ${pres.label}`
                                                },
                                                [
                                                    h('i', {
                                                        class: `fa-solid ${pres.icon}`,
                                                        'aria-hidden': 'true'
                                                    }),
                                                    h('span', pres.label)
                                                ]
                                            )
                                        )
                                    })
                                ])
                            )
                        )
                    ])
                ])
            ])
    }
})
</script>