<template>
    <section
        id="consultation-panel"
        class="bg-white rounded-lg border border-neutral-200 p-6 mt-6"
        :aria-label="t('consultation.panel.title')"
    >
        <div class="flex items-center justify-between mb-4">
            <header>
                <h2 class="text-lg">{{ t('consultation.panel.title') }}</h2>
                <p class="text-sm text-neutral-600">{{ t('consultation.panel.subtitle') }}</p>
            </header>
            <Can subject="consultation_records" :actions="['create']">
                <AppButton
                    buttonStyle="primary"
                    test-id="consultation-add-button"
                    @click="openDialog()"
                >
                    {{ t('consultation.panel.add') }}
                </AppButton>
            </Can>
        </div>

        <Table
            :cols="columns"
            :column-labels="columnLabels"
            :rows="rows"
            :entities="records"
            :page="1"
            :total="records.length"
            :per-page="Math.max(records.length, 1)"
            :total-pages="1"
            :entity-name="t('consultation.panel.entity')"
            :loading="loading"
            subject="consultation_records"
            :skip-padding="true"
            :hide-view="() => true"
            :on-edit="(row: { id: string }) => openDialog(records.find((r) => r.id === row.id))"
            :handle-delete="handleDelete"
            :on-next-page="noop"
            :on-previous-page="noop"
            :set-page="noop"
            :on-success="load"
            test-id="consultation-records-table"
        />
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import Table from '../Table.vue'
import ConfirmDialog from '../ConfirmDialog.vue'
import ConsultationDialog from './ConsultationDialog.vue'
import {
    CONSULTATION_ERROR_I18N_PREFIX,
    createConsultationRecord,
    deleteConsultationRecord,
    listConsultationRecords,
    updateConsultationRecord,
    type ConsultationRecord
} from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage, formatDateToDay } from '@/util/util'

const props = defineProps<{
    recordType: string
    recordId: string
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()
const loading = ref(false)
const records = ref<ConsultationRecord[]>([])

const columns = ['topic', 'heldAt', 'method', 'participants']
const columnLabels = computed(() => ({
    topic: t('consultation.columns.topic'),
    heldAt: t('consultation.columns.heldAt'),
    method: t('consultation.columns.method'),
    participants: t('consultation.columns.participants')
}))

const rows = computed(() =>
    records.value.map((r) => ({
        id: r.id,
        topic: r.topic,
        heldAt: formatDateToDay(r.heldAt),
        method: t(`consultation.methods.${r.method}`),
        participants: (r.participants ?? [])
            .map((p) => p.name || p.userId || '')
            .filter(Boolean)
            .join(', ')
    }))
)

function noop() {}

async function load() {
    loading.value = true
    try {
        records.value = await listConsultationRecords(authStore, props.recordType, props.recordId)
    } catch (err) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((err as any)?.response?.data, t, CONSULTATION_ERROR_I18N_PREFIX),
            'error'
        )
    } finally {
        loading.value = false
    }
}

function openDialog(existing?: ConsultationRecord) {
    dialog.openDialog(ConsultationDialog, {
        recordType: props.recordType,
        recordId: props.recordId,
        existing: existing ?? null,
        onClose: () => dialog.closeDialog(),
        onSubmit: async (payload: import('./endpoints').ConsultationRecordPayload) => {
            try {
                if (existing) {
                    await updateConsultationRecord(authStore, existing.id, payload)
                    toast.showToast(t('common.success'), t('consultation.panel.updated'), 'success')
                } else {
                    await createConsultationRecord(authStore, payload)
                    toast.showToast(t('common.success'), t('consultation.panel.created'), 'success')
                }
                await load()
            } catch (err) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage((err as any)?.response?.data, t, CONSULTATION_ERROR_I18N_PREFIX),
                    'error'
                )
                throw err
            }
        }
    })
}

async function handleDelete(row: { id: string }) {
    dialog.openDialog(ConfirmDialog, {
        title: t('consultation.panel.deleteTitle'),
        message: t('consultation.panel.deleteMessage'),
        onConfirm: async () => {
            await deleteConsultationRecord(authStore, row.id)
            await load()
            dialog.closeDialog()
        },
        onCancel: () => dialog.closeDialog()
    })
}

onMounted(load)
</script>