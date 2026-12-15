<template>
    <div class="space-y-8" test-id="program-planning">
        <div v-if="loading" class="flex justify-center py-12">
            <Spinner width="5" />
        </div>
        <template v-else-if="suggestions">
            <PlanningTable
                :title="t('audit.planning.sites_section')"
                :rows="suggestions.sites"
                subject-type="site"
                test-id="planning-sites-table"
                @accept="openDecision('accept', $event)"
                @override="openDecision('override', $event)"
            />
            <PlanningTable
                :title="t('audit.planning.processes_section')"
                :rows="suggestions.processes"
                subject-type="process"
                test-id="planning-processes-table"
                @accept="openDecision('accept', $event)"
                @override="openDecision('override', $event)"
            />
        </template>
        <p v-else class="text-sm text-neutral-500">{{ t('audit.planning.empty') }}</p>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref, defineComponent, h } from 'vue'
import { useI18n } from 'vue-i18n'
import Spinner from '../Spinner.vue'
import AppButton from '../AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import Can from '../Can.vue'
import {
    getAuditFrequencySuggestions,
    recordAuditFrequencyDecision,
    type AuditFrequencySuggestion
} from './endpoints'
import ProgramPlanningDecisionDialog from './program-planning-decision-dialog.vue'

const props = defineProps<{
    programId: string
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()

const loading = ref(false)
const suggestions = ref<Awaited<ReturnType<typeof getAuditFrequencySuggestions>> | null>(null)
const saving = ref(false)

const loadSuggestions = async () => {
    loading.value = true
    try {
        suggestions.value = await getAuditFrequencySuggestions(props.programId, authStore)
    } catch (error: any) {
        suggestions.value = null
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.audit') ||
                t('audit.planning.toast_load_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

const submitDecision = async (
    mode: 'accept' | 'override',
    suggestion: AuditFrequencySuggestion,
    payload: { intervalMonths?: number; reason?: string }
) => {
    saving.value = true
    try {
        await recordAuditFrequencyDecision(
            props.programId,
            {
                subjectType: suggestion.subjectType,
                siteId: suggestion.siteId || undefined,
                processName: suggestion.processName || undefined,
                decision: mode === 'accept' ? 'accepted' : 'overridden',
                intervalMonths:
                    mode === 'override'
                        ? payload.intervalMonths
                        : suggestion.suggestedIntervalMonths,
                reason: mode === 'override' ? payload.reason : undefined
            },
            authStore
        )
        toast.showToast(t('common.success'), t('audit.planning.toast_decision_saved'), 'success')
        dialog.closeDialog()
        await loadSuggestions()
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.audit') ||
                t('audit.planning.toast_decision_failed'),
            'error'
        )
    } finally {
        saving.value = false
    }
}

const openDecision = (mode: 'accept' | 'override', suggestion: AuditFrequencySuggestion) => {
    dialog.openDialog(ProgramPlanningDecisionDialog, {
        mode,
        suggestion,
        loading: saving,
        onConfirm: (payload: { intervalMonths?: number; reason?: string }) =>
            submitDecision(mode, suggestion, payload),
        onCancel: () => dialog.closeDialog()
    })
}

onMounted(() => {
    void loadSuggestions()
})

const PlanningTable = defineComponent({
    name: 'PlanningTable',
    props: {
        title: { type: String, required: true },
        rows: { type: Array as () => AuditFrequencySuggestion[], required: true },
        subjectType: { type: String as () => 'site' | 'process', required: true },
        testId: { type: String, default: '' }
    },
    emits: ['accept', 'override'],
    setup(tableProps, { emit }) {
        const { t: tableT } = useI18n()

        const rowName = (row: AuditFrequencySuggestion) =>
            tableProps.subjectType === 'site'
                ? row.siteName || tableT('training.main.na')
                : row.processName || tableT('training.main.na')

        const decisionSummary = (row: AuditFrequencySuggestion) => {
            const d = row.currentDecision
            if (!d) return tableT('audit.planning.no_decision')
            const months = tableT('audit.planning.interval_months', { count: d.intervalMonths })
            if (d.decision === 'overridden') {
                return tableT('audit.planning.decision_overridden', { months })
            }
            return tableT('audit.planning.decision_accepted', { months })
        }

        return () => {
            if (!tableProps.rows.length) {
                return h('section', { class: 'border rounded-lg p-4 bg-white', 'test-id': tableProps.testId }, [
                    h('h3', { class: 'text-base font-medium mb-2' }, tableProps.title),
                    h('p', { class: 'text-sm text-neutral-500' }, tableT('audit.planning.no_rows'))
                ])
            }

            return h('section', { class: 'border rounded-lg p-4 bg-white overflow-x-auto', 'test-id': tableProps.testId }, [
                h('h3', { class: 'text-base font-medium mb-4' }, tableProps.title),
                h('table', { class: 'min-w-full text-sm' }, [
                    h('thead', [
                        h('tr', { class: 'border-b border-neutral-200 text-left' }, [
                            h('th', { scope: 'col', class: 'py-2 pr-4 font-medium' }, tableT('audit.planning.col_name')),
                            h('th', { scope: 'col', class: 'py-2 px-2 font-medium' }, tableT('audit.planning.col_score')),
                            h(
                                'th',
                                { scope: 'col', class: 'py-2 px-2 font-medium' },
                                tableT('audit.planning.col_suggested_interval')
                            ),
                            h('th', { scope: 'col', class: 'py-2 px-2 font-medium min-w-48' }, tableT('audit.planning.col_signals')),
                            h('th', { scope: 'col', class: 'py-2 px-2 font-medium' }, tableT('audit.planning.col_decision')),
                            h('th', { scope: 'col', class: 'py-2 pl-2 font-medium' }, tableT('audit.planning.col_actions'))
                        ])
                    ]),
                    h(
                        'tbody',
                        tableProps.rows.map((row) =>
                            h('tr', { key: `${row.subjectType}-${row.siteId || row.processName}`, class: 'border-b border-neutral-100' }, [
                                h('th', { scope: 'row', class: 'py-3 pr-4 font-normal text-left' }, rowName(row)),
                                h('td', { class: 'py-3 px-2' }, String(row.score)),
                                h(
                                    'td',
                                    { class: 'py-3 px-2' },
                                    tableT('audit.planning.interval_months', {
                                        count: row.suggestedIntervalMonths
                                    })
                                ),
                                h(
                                    'td',
                                    { class: 'py-3 px-2' },
                                    h(
                                        'ul',
                                        { class: 'space-y-1 list-none' },
                                        row.signals.map((signal) =>
                                            h('li', { key: signal.key, class: 'text-xs text-neutral-700' }, [
                                                h('span', { class: 'font-medium' }, `${tableT(signal.labelKey)}: `),
                                                h('span', `${signal.points} — ${signal.detail}`)
                                            ])
                                        )
                                    )
                                ),
                                h('td', { class: 'py-3 px-2 text-neutral-700' }, decisionSummary(row)),
                                h(
                                    'td',
                                    { class: 'py-3 pl-2' },
                                    h(
                                        Can,
                                        { subject: 'audit_programs', actions: ['update'] },
                                        {
                                            default: () =>
                                                h('div', { class: 'flex flex-wrap gap-2' }, [
                                                    h(
                                                        AppButton,
                                                        {
                                                            buttonStyle: 'secondary',
                                                            type: 'button',
                                                            onClick: () => emit('accept', row)
                                                        },
                                                        () => tableT('audit.planning.accept')
                                                    ),
                                                    h(
                                                        AppButton,
                                                        {
                                                            buttonStyle: 'primary',
                                                            type: 'button',
                                                            onClick: () => emit('override', row)
                                                        },
                                                        () => tableT('audit.planning.override')
                                                    )
                                                ])
                                        }
                                    )
                                )
                            ])
                        )
                    )
                ])
            ])
        }
    }
})
</script>