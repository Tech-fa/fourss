<template>
    <div
        id="auditor-competence-panel"
        class="bg-white rounded-lg shadow-lg w-full max-w-3xl p-8 space-y-6"
        aria-label="Auditor competence"
    >
        <div class="flex justify-between items-start gap-4">
            <div>
                <h3 class="text-lg font-semibold">{{ t('audit.competence.title') }}</h3>
                <p class="text-sm text-neutral-600">{{ personnelName }}</p>
            </div>
            <span
                v-if="summary"
                class="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
                :class="
                    summary.competentAsLead
                        ? 'bg-green-100 text-green-800'
                        : 'bg-amber-100 text-amber-900'
                "
                test-id="competent-as-lead-badge"
            >
                {{
                    summary.competentAsLead
                        ? t('audit.competence.badge_competent_lead')
                        : t('audit.competence.badge_not_competent_lead')
                }}
            </span>
        </div>

        <div v-if="loading" class="flex justify-center py-8">
            <Spinner />
        </div>

        <template v-else-if="summary">
            <section>
                <div class="flex justify-between items-center mb-3">
                    <h4 class="font-medium">{{ t('audit.competence.records_heading') }}</h4>
                    <Can subject="auditor_competence" :actions="['create']">
                        <AppButton
                            type="button"
                            buttonStyle="secondary"
                            test-id="add-competence-record-button"
                            @click="openRecordDialog()"
                        >
                            {{ t('audit.competence.add_record') }}
                        </AppButton>
                    </Can>
                </div>
                <ul class="divide-y border rounded-md" test-id="competence-records-list">
                    <li
                        v-for="record in summary.records"
                        :key="record.id"
                        class="p-3 flex justify-between gap-4 text-sm"
                    >
                        <div>
                            <p class="font-medium">{{ record.title }}</p>
                            <p class="text-neutral-500">
                                {{ t(`audit.competence.kind_${record.kind}`) }}
                                <span v-if="record.expiresOn">
                                    · {{ t('audit.competence.expires') }}
                                    {{ formatDate(record.expiresOn) }}
                                </span>
                            </p>
                        </div>
                        <Can subject="auditor_competence" :actions="['update']">
                            <AppButton
                                type="button"
                                buttonStyle="neutral"
                                test-id="edit-competence-record-button"
                                @click="openRecordDialog(record)"
                            >
                                {{ t('common.edit') }}
                            </AppButton>
                        </Can>
                    </li>
                    <li v-if="!summary.records.length" class="p-4 text-neutral-500 text-sm">
                        {{ t('audit.competence.no_records') }}
                    </li>
                </ul>
            </section>

            <section>
                <h4 class="font-medium mb-2">{{ t('audit.competence.audits_performed_heading') }}</h4>
                <ul class="text-sm space-y-1" test-id="audits-performed-list">
                    <li v-for="row in summary.auditsPerformed" :key="row.auditInstanceId">
                        {{ row.auditId || row.auditInstanceId }}
                        <span class="text-neutral-500">· {{ row.roleName }}</span>
                    </li>
                    <li v-if="!summary.auditsPerformed.length" class="text-neutral-500">
                        {{ t('audit.competence.no_audits') }}
                    </li>
                </ul>
            </section>
        </template>

        <div class="flex justify-end">
            <AppButton type="button" buttonStyle="secondary" @click="onCancel">
                {{ t('common.close') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { DateTime } from 'luxon'
import AppButton from '../AppButton.vue'
import Spinner from '../Spinner.vue'
import Can from '../Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useDialog } from '@/stores/dialog'
import { apiGet } from '@/util/api'
import CompetenceRecordDialog from './competence-record-dialog.vue'
import type { AuditPersonnel } from '@/util/interfaces'

type CompetenceSummary = {
    records: Array<{
        id: string
        kind: string
        title: string
        expiresOn?: number | null
    }>
    auditsPerformed: Array<{
        auditInstanceId: string
        auditId: string | null
        roleName: string | null
    }>
    competentAsLead: boolean
}

const props = defineProps<{
    personnel: AuditPersonnel
    onCancel: () => void
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const dialog = useDialog()
const loading = ref(true)
const summary = ref<CompetenceSummary | null>(null)

const personnelName = computed(
    () => `${props.personnel.firstName} ${props.personnel.lastName}`.trim(),
)

const formatDate = (ms: number) =>
    DateTime.fromMillis(ms, { zone: 'utc' }).toISODate() || ''

const load = async () => {
    loading.value = true
    try {
        summary.value = await apiGet<CompetenceSummary>(
            `/audits/personnels/${props.personnel.id}/competence`,
            authStore,
        )
    } finally {
        loading.value = false
    }
}

const openRecordDialog = (record?: CompetenceSummary['records'][0]) => {
    dialog.openDialog(CompetenceRecordDialog, {
        personnelId: props.personnel.id,
        recordId: record?.id,
        initialKind: record?.kind,
        initialTitle: record?.title,
        onSaved: () => {
            dialog.closeDialog()
            void load()
        },
        onCancel: () => dialog.closeDialog(),
    })
}

onMounted(() => {
    void load()
})
</script>