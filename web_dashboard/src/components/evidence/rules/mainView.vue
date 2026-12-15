<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <div class="p-4 space-y-4">
            <div>
                <h1 class="text-lg">{{ t('evidence.rules.title') }}</h1>
                <p class="text-sm text-neutral-600">{{ t('evidence.rules.subtitle') }}</p>
            </div>
            <div class="bg-white border border-neutral-200 rounded-md p-4 space-y-4">
                <div class="flex flex-wrap gap-3 items-end">
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('evidence.rules.record_type_label') }}
                        <Select2
                            v-model="addRecordType"
                            class="mt-1 min-w-[14rem]"
                            :values="recordTypeOptions"
                            :display="recordTypeLabel"
                            :placeholder="t('evidence.rules.record_type_placeholder')"
                            test-id="evidence-rules-record-type"
                        />
                    </label>
                    <Can subject="evidence_rules" :actions="['create']">
                        <AppButton
                            button-style="primary"
                            test-id="evidence-rules-add-button"
                            :disabled="!addRecordType"
                            @click="openAddRule"
                        >
                            {{ t('evidence.rules.add_rule') }}
                        </AppButton>
                    </Can>
                </div>
                <table class="min-w-full text-sm" test-id="evidence-rules-table">
                    <thead>
                        <tr class="text-left border-b">
                            <th class="p-2">{{ t('evidence.rules.col_record_type') }}</th>
                            <th class="p-2">{{ t('evidence.rules.col_clause') }}</th>
                            <th class="p-2">{{ t('evidence.rules.col_standard') }}</th>
                            <th class="p-2">{{ t('evidence.rules.col_enabled') }}</th>
                            <th class="p-2">{{ t('evidence.rules.col_actions') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="rule in rules" :key="rule.id" class="border-b">
                            <td class="p-2">{{ recordTypeLabelDisplay(rule.recordType) }}</td>
                            <td class="p-2">{{ rule.clauseNumber }} — {{ rule.clauseTitle }}</td>
                            <td class="p-2">{{ rule.standardVersionLabel }}</td>
                            <td class="p-2">
                                <Can subject="evidence_rules" :actions="['update']">
                                    <label class="inline-flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            :checked="rule.enabled"
                                            :aria-label="t('evidence.rules.toggle_enabled', { clause: rule.clauseNumber })"
                                            :test-id="`evidence-rule-enabled-${rule.id}`"
                                            @change="toggleEnabled(rule, ($event.target as HTMLInputElement).checked)"
                                        />
                                        <span>{{
                                            rule.enabled ? t('evidence.rules.enabled') : t('evidence.rules.disabled')
                                        }}</span>
                                    </label>
                                </Can>
                                <span v-if="rule.seeded" class="text-xs text-neutral-500 ms-2">{{
                                    t('evidence.rules.seeded_badge')
                                }}</span>
                            </td>
                            <td class="p-2 flex flex-wrap gap-2">
                                <Can subject="evidence_rules" :actions="['update']">
                                    <AppButton
                                        button-style="secondary"
                                        class="text-xs!"
                                        :loading="applyingId === rule.id"
                                        :test-id="`evidence-rule-apply-${rule.id}`"
                                        @click="applyRule(rule)"
                                    >
                                        {{ t('evidence.rules.apply') }}
                                    </AppButton>
                                </Can>
                                <Can subject="evidence_rules" :actions="['delete']">
                                    <AppButton
                                        button-style="danger"
                                        class="text-xs!"
                                        :warn-before="t('evidence.rules.delete_confirm')"
                                        :loading="deletingId === rule.id"
                                        :test-id="`evidence-rule-delete-${rule.id}`"
                                        @click="removeRule(rule.id)"
                                    >
                                        {{ t('evidence.rules.delete') }}
                                    </AppButton>
                                </Can>
                            </td>
                        </tr>
                    </tbody>
                </table>
                <p v-if="!loading && !rules.length" class="text-sm text-neutral-500">
                    {{ t('evidence.rules.empty') }}
                </p>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import Select2 from '@/components/Select2.vue'
import ClausePicker from '../ClausePicker.vue'
import {
    applyEvidenceRule,
    createEvidenceRule,
    deleteEvidenceRule,
    EVIDENCE_ERROR_I18N_PREFIX,
    listEvidenceRecordTypes,
    listEvidenceRules,
    updateEvidenceRule,
    type EvidenceRecordType,
    type EvidenceRule,
} from '../endpoints'
import { useAuthStore } from '@/stores/auth'
import { useDialog } from '@/stores/dialog'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const { t } = useI18n()
const auth = useAuthStore()
const dialog = useDialog()
const toast = useToast()

const loading = ref(true)
const rules = ref<EvidenceRule[]>([])
const recordTypes = ref<EvidenceRecordType[]>([])
const addRecordType = ref('')
const applyingId = ref<string | null>(null)
const deletingId = ref<string | null>(null)
const pickerSubmitting = ref(false)

const crumbs = computed(() => [
    { name: t('nav.admin'), path: '/admin/users', icon: 'fa-solid fa-gear' },
    { name: t('evidence.rules.title'), path: '/admin/evidence-rules', icon: 'fa-solid fa-link' },
])

const recordTypeOptions = computed(() => recordTypes.value.map((row) => row.type))

function recordTypeLabel(type: string) {
    return recordTypeLabelDisplay(type)
}

function recordTypeLabelDisplay(type: string) {
    const key = `evidence.recordTypes.${type}`
    const translated = t(key)
    return translated === key ? type : translated
}

async function load() {
    loading.value = true
    try {
        const [rulesList, types] = await Promise.all([listEvidenceRules(auth), listEvidenceRecordTypes(auth)])
        rules.value = rulesList
        recordTypes.value = types
        if (!addRecordType.value && types.length) {
            addRecordType.value = types[0].type
        }
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.rules.load_failed'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

function openAddRule() {
    if (!addRecordType.value) return
    dialog.openDialog(ClausePicker, {
        submitting: pickerSubmitting,
        onCancel: () => dialog.closeDialog(),
        onSubmit: async (payload: { clauseIds: string[] }) => {
            pickerSubmitting.value = true
            try {
                for (const clauseId of payload.clauseIds) {
                    await createEvidenceRule({ recordType: addRecordType.value, clauseId }, auth)
                }
                toast.showToast(t('common.success'), t('evidence.rules.added'), 'success')
                dialog.closeDialog()
                await load()
            } catch (error: unknown) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(
                        (error as { response?: { data?: unknown } })?.response?.data,
                        t,
                        EVIDENCE_ERROR_I18N_PREFIX,
                    ) || t('evidence.rules.add_failed'),
                    'error',
                )
            } finally {
                pickerSubmitting.value = false
            }
        },
    })
}

async function toggleEnabled(rule: EvidenceRule, enabled: boolean) {
    try {
        await updateEvidenceRule(rule.id, enabled, auth)
        rule.enabled = enabled
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.rules.update_failed'),
            'error',
        )
        await load()
    }
}

async function applyRule(rule: EvidenceRule) {
    applyingId.value = rule.id
    try {
        const result = await applyEvidenceRule(rule.id, auth)
        toast.showToast(
            t('common.success'),
            t('evidence.rules.apply_result', { count: result.created }),
            'success',
        )
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.rules.apply_failed'),
            'error',
        )
    } finally {
        applyingId.value = null
    }
}

async function removeRule(id: string) {
    deletingId.value = id
    try {
        await deleteEvidenceRule(id, auth)
        toast.showToast(t('common.success'), t('evidence.rules.deleted'), 'success')
        await load()
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, EVIDENCE_ERROR_I18N_PREFIX) ||
                t('evidence.rules.delete_failed'),
            'error',
        )
    } finally {
        deletingId.value = null
    }
}

onMounted(load)
</script>