<template>
    <div>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
            <div>
                <label class="block text-sm font-medium mb-1" for="sent-filter-source">{{
                    t('reminders.sent.source_filter')
                }}</label>
                <AppInput
                    id="sent-filter-source"
                    v-model="filters.source"
                    :placeholder="t('reminders.sent.source_filter')"
                    hide-icon
                />
            </div>
            <div>
                <label class="block text-sm font-medium mb-1" for="sent-filter-recipient">{{
                    t('reminders.sent.recipient_filter')
                }}</label>
                <AppInput
                    id="sent-filter-recipient"
                    v-model="filters.recipient"
                    :placeholder="t('reminders.sent.recipient_filter')"
                    hide-icon
                />
            </div>
            <div>
                <label class="block text-sm font-medium mb-1" for="sent-filter-kind">{{
                    t('reminders.sent.kind_filter')
                }}</label>
                <select
                    id="sent-filter-kind"
                    v-model="filters.kind"
                    class="w-full border rounded px-2 py-2"
                    :aria-label="t('reminders.sent.kind_filter')"
                >
                    <option v-for="opt in kindOptions" :key="opt.id" :value="opt.id">
                        {{ opt.label }}
                    </option>
                </select>
            </div>
            <div class="flex items-end">
                <AppButton buttonStyle="primary" test-id="sent-log-apply" @click="load">
                    {{ t('reminders.sent.apply_filters') }}
                </AppButton>
            </div>
        </div>
        <Table
            :skip-padding="true"
            :cols="columns"
            :column-labels="columnLabels"
            :rows="rows"
            :entities="items"
            :page="page"
            :total="total"
            :per-page="perPage"
            :total-pages="totalPages"
            :loading="loading"
            :search-loading="false"
            :search-placeholder="t('reminders.sent.search')"
            :on-search="noop"
            :on-next-page="nextPage"
            :on-previous-page="prevPage"
            :set-page="setPage"
            subject="reminders"
            :entity-name="t('reminders.sent.col_kind')"
            :on-success="noop"
            :hide-view="() => true"
            :hide-edit="() => true"
            :handle-delete="undefined"
        />
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import AppInput from '@/components/AppInput.vue'
import Table from '@/components/Table.vue'
import { useAuthStore } from '@/stores/auth'
import { apiGet } from '@/util/api'
import type { ReminderSendRow } from './types'

const { t } = useI18n()
const authStore = useAuthStore()

const items = ref<ReminderSendRow[]>([])
const loading = ref(true)
const page = ref(1)
const perPage = 25
const total = ref(0)
const filters = ref({ source: '', recipient: '', kind: '' })

const columns = ['source', 'record', 'recipient', 'channel', 'kind', 'sentAt']
const columnLabels = computed(() => ({
    source: t('reminders.sent.col_source'),
    record: t('reminders.sent.col_record'),
    recipient: t('reminders.sent.col_recipient'),
    channel: t('reminders.sent.col_channel'),
    kind: t('reminders.sent.col_kind'),
    sentAt: t('reminders.sent.col_sent_at')
}))

const kindOptions = computed(() => [
    { id: '', label: t('reminders.sent.kind_all') },
    { id: 'reminder', label: t('reminders.sent.kind_reminder') },
    { id: 'escalation', label: t('reminders.sent.kind_escalation') }
])

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / perPage)))

const rows = computed(() =>
    items.value.map((item) => ({
        id: item.id,
        source: item.sourceKey,
        record: item.titleSnapshot,
        recipient: item.recipientEmail,
        channel: t(`reminders.sent.channel_${item.channel}`),
        kind:
            item.kind === 'escalation' && item.escalationLevel
                ? `${t('reminders.sent.kind_escalation')} (${item.escalationLevel})`
                : t(`reminders.sent.kind_${item.kind}`),
        sentAt: formatToronto(item.sentAt)
    }))
)

function formatToronto(ms: number) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Toronto',
        dateStyle: 'medium',
        timeStyle: 'short'
    }).format(new Date(ms))
}

function noop() {}

async function load() {
    loading.value = true
    try {
        const params = new URLSearchParams({
            page: String(page.value),
            perPage: String(perPage)
        })
        if (filters.value.source) params.set('source', filters.value.source)
        if (filters.value.recipient) params.set('recipient', filters.value.recipient)
        if (filters.value.kind) params.set('kind', filters.value.kind)
        const response = await apiGet<{ data: ReminderSendRow[]; totalCount: number }>(
            `reminders/sent?${params}`,
            authStore
        )
        items.value = response.data ?? []
        total.value = response.totalCount ?? 0
    } finally {
        loading.value = false
    }
}

function nextPage() {
    if (page.value < totalPages.value) {
        page.value += 1
        load()
    }
}
function prevPage() {
    if (page.value > 1) {
        page.value -= 1
        load()
    }
}
function setPage(p: number) {
    page.value = p
    load()
}

onMounted(load)
</script>