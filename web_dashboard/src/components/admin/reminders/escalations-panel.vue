<template>
    <div>
        <Can subject="reminders" :actions="['create']">
            <AppButton buttonStyle="primary" class="mb-3" test-id="add-escalation-button" @click="openCreate">
                {{ t('reminders.escalations.add') }}
            </AppButton>
        </Can>
        <Table
            :skip-padding="true"
            :cols="['source', 'anchor', 'level', 'overdue', 'recipients', 'enabled']"
            :column-labels="{
                source: t('reminders.record_type'),
                anchor: t('reminders.date'),
                level: t('reminders.escalations.level'),
                overdue: t('reminders.escalations.overdue_days'),
                recipients: t('reminders.escalations.recipients'),
                enabled: t('reminders.col_enabled')
            }"
            :rows="tableRows"
            :entities="escalations"
            :page="1"
            :total="escalations.length"
            :per-page="escalations.length || 10"
            :total-pages="1"
            :loading="loading"
            :search-loading="false"
            :on-search="noop"
            :on-next-page="noop"
            :on-previous-page="noop"
            :set-page="noop"
            subject="reminders"
            :entity-name="t('reminders.escalations.add')"
            :on-success="load"
            :hide-view="() => true"
            :on-edit="openEdit"
            :handle-delete="confirmDelete"
        />
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Can from '@/components/Can.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import Table from '@/components/Table.vue'
import { useAuthStore } from '@/stores/auth'
import { useDialog } from '@/stores/dialog'
import { useToast } from '@/stores/notification'
import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import EscalationDialog from './escalation-dialog.vue'
import type { ReminderEscalation, ReminderEscalationInput, ReminderSource } from './types'

const { t } = useI18n()
const authStore = useAuthStore()
const dialog = useDialog()
const toast = useToast()

const escalations = ref<ReminderEscalation[]>([])
const loading = ref(false)
const sources = ref<ReminderSource[]>([])

const tableRows = computed(() =>
    escalations.value.map((row) => ({
        id: row.id,
        source: row.sourceKey,
        anchor: row.anchorKey,
        level: String(row.level),
        overdue: String(row.overdueDays),
        recipients: row.recipientKeys
            .map((key) => t(`reminders.escalations.recipient_${key}`))
            .join(', '),
        enabled: row.enabled ? t('reminders.enabled') : t('reminders.disabled')
    }))
)

function noop() {}

async function load() {
    loading.value = true
    try {
        const [listed, catalog] = await Promise.all([
            apiGet<ReminderEscalation[]>('reminders/escalations', authStore),
            apiGet<{ sources: ReminderSource[] }>('reminders/catalog', authStore)
        ])
        escalations.value = listed ?? []
        sources.value = catalog.sources ?? []
    } finally {
        loading.value = false
    }
}

function openCreate() {
    dialog.openDialog(EscalationDialog, {
        sources: sources.value,
        onCancel: dialog.closeDialog,
        onSubmit: async (payload: ReminderEscalationInput) => {
            await apiPost('reminders/escalations', payload, authStore)
            dialog.closeDialog()
            await load()
            toast.showToast(t('common.success'), t('reminders.escalations.toast_saved'), 'success')
        }
    })
}

function openEdit(row: ReminderEscalation) {
    dialog.openDialog(EscalationDialog, {
        sources: sources.value,
        escalation: row,
        onCancel: dialog.closeDialog,
        onSubmit: async (payload: ReminderEscalationInput) => {
            await apiPut(`reminders/escalations/${row.id}`, payload, authStore)
            dialog.closeDialog()
            await load()
            toast.showToast(t('common.success'), t('reminders.escalations.toast_saved'), 'success')
        }
    })
}

function confirmDelete(row: ReminderEscalation) {
    dialog.openDialog(ConfirmDialog, {
        message: t('reminders.escalations.delete_confirm'),
        onCancel: dialog.closeDialog,
        onConfirm: async () => {
            await apiDelete(`reminders/escalations/${row.id}`, authStore)
            dialog.closeDialog()
            await load()
        }
    })
}

onMounted(load)
</script>