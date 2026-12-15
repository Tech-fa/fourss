<template>
    <div class="space-y-4" test-id="ai-call-log-table">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
                <label class="mb-1 block text-sm font-medium text-neutral-700" for="ai-log-feature">
                    {{ t('ai.call_log.filter_feature') }}
                </label>
                <Select2
                    id="ai-log-feature"
                    v-model="featureFilter"
                    :values="featureOptions"
                    optional
                    :placeholder="t('ai.call_log.filter_feature')"
                    :display="(item: { label: string }) => item.label"
                    test-id="ai-call-log-feature"
                />
            </div>
            <div>
                <label class="mb-1 block text-sm font-medium text-neutral-700" for="ai-log-user">
                    {{ t('ai.call_log.filter_user') }}
                </label>
                <input
                    id="ai-log-user"
                    v-model="filters.userId"
                    type="search"
                    class="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm"
                    :placeholder="t('ai.call_log.filter_user_placeholder')"
                />
            </div>
            <div>
                <label class="mb-1 block text-sm font-medium text-neutral-700" for="ai-log-model">
                    {{ t('ai.call_log.filter_model') }}
                </label>
                <input
                    id="ai-log-model"
                    v-model="filters.model"
                    type="search"
                    class="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm"
                    :placeholder="t('ai.call_log.filter_model_placeholder')"
                />
            </div>
            <div>
                <label class="mb-1 block text-sm font-medium text-neutral-700" for="ai-log-from">
                    {{ t('ai.call_log.filter_from') }}
                </label>
                <input
                    id="ai-log-from"
                    v-model="filters.fromDate"
                    type="datetime-local"
                    class="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm"
                />
            </div>
            <div>
                <label class="mb-1 block text-sm font-medium text-neutral-700" for="ai-log-to">
                    {{ t('ai.call_log.filter_to') }}
                </label>
                <input
                    id="ai-log-to"
                    v-model="filters.toDate"
                    type="datetime-local"
                    class="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm"
                />
            </div>
            <div class="flex items-end">
                <AppButton type="button" button-style="secondary" test-id="ai-call-log-apply" @click="applyFilters">
                    {{ t('ai.call_log.apply_filters') }}
                </AppButton>
            </div>
        </div>
        <p v-if="loading" class="text-sm text-neutral-500">{{ t('ai.call_log.loading') }}</p>
        <p v-else-if="loadError" class="text-sm text-red-600">{{ loadError }}</p>
        <template v-else>
            <table class="min-w-full text-sm">
                <thead>
                    <tr class="border-b text-left">
                        <th class="p-2">{{ t('ai.call_log.col_called_at') }}</th>
                        <th class="p-2">{{ t('ai.call_log.col_feature') }}</th>
                        <th class="p-2">{{ t('ai.call_log.col_user') }}</th>
                        <th class="p-2">{{ t('ai.call_log.col_model') }}</th>
                        <th class="p-2">{{ t('ai.call_log.col_route') }}</th>
                        <th class="p-2">{{ t('ai.call_log.col_outcome') }}</th>
                        <th class="p-2">{{ t('ai.call_log.col_duration') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row in rows" :key="row.id" class="border-b">
                        <td class="p-2 whitespace-nowrap">{{ formatDate(row.calledAt) }}</td>
                        <td class="p-2">{{ featureLabel(row.feature) }}</td>
                        <td class="p-2">{{ row.userId || '—' }}</td>
                        <td class="p-2">{{ row.model }}</td>
                        <td class="p-2">
                            <span class="font-mono text-xs">{{ row.httpMethod }} {{ row.route }}</span>
                        </td>
                        <td class="p-2">{{ row.outcome }} ({{ row.statusCode }})</td>
                        <td class="p-2">{{ row.durationMs }} ms</td>
                    </tr>
                </tbody>
            </table>
            <p v-if="!rows.length" class="text-sm text-neutral-500">{{ t('ai.call_log.empty') }}</p>
            <div v-if="totalPages > 1" class="flex flex-wrap items-center gap-2 text-sm">
                <AppButton
                    type="button"
                    button-style="secondary"
                    :disabled="page <= 1"
                    test-id="ai-call-log-prev"
                    @click="changePage(page - 1)"
                >
                    {{ t('ai.call_log.previous') }}
                </AppButton>
                <span>{{ t('ai.call_log.page_of', { page, total: totalPages }) }}</span>
                <AppButton
                    type="button"
                    button-style="secondary"
                    :disabled="page >= totalPages"
                    test-id="ai-call-log-next"
                    @click="changePage(page + 1)"
                >
                    {{ t('ai.call_log.next') }}
                </AppButton>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { formatApiErrorMessage } from '@/util/util'
import {
    AI_ERROR_I18N_PREFIX,
    listAiCallLogs,
    type AiCallLogItem,
    type AiFeatureKey,
} from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()

const perPage = 50
const maxPerPage = 100
const page = ref(1)
const total = ref(0)
const rows = ref<AiCallLogItem[]>([])
const loading = ref(false)
const loadError = ref<string | null>(null)

const featureFilter = ref<{ value: string; label: string } | null>(null)

const filters = ref({
    userId: '',
    model: '',
    fromDate: '',
    toDate: '',
})

const applied = ref({
    feature: '' as '' | AiFeatureKey,
    userId: '',
    model: '',
    fromDate: '',
    toDate: '',
})

const featureOptions = computed(() => [
    { value: 'agent_helper', label: t('ai.features.agent_helper') },
    { value: 'document_text', label: t('ai.features.document_text') },
    { value: 'clause_suggestions', label: t('ai.features.clause_suggestions') },
    { value: 'readiness_scan', label: t('ai.features.readiness_scan') },
])

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / perPage)))

function featureLabel(feature: AiFeatureKey) {
    const key = `ai.features.${feature}`
    const translated = t(key)
    return translated === key ? feature : translated
}

function formatDate(ms: number) {
    return new Date(ms).toLocaleString()
}

function dateToEpoch(value: string): number | undefined {
    if (!value) return undefined
    const parsed = Date.parse(value)
    return Number.isNaN(parsed) ? undefined : parsed
}

async function load() {
    loading.value = true
    loadError.value = null
    try {
        const response = await listAiCallLogs(
            {
                feature: applied.value.feature || undefined,
                userId: applied.value.userId.trim() || undefined,
                model: applied.value.model.trim() || undefined,
                from: dateToEpoch(applied.value.fromDate),
                to: dateToEpoch(applied.value.toDate),
                page: page.value,
                perPage: Math.min(perPage, maxPerPage),
            },
            auth,
        )
        rows.value = response.items
        total.value = response.total
        page.value = response.page
    } catch (error: unknown) {
        loadError.value =
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, AI_ERROR_I18N_PREFIX) ||
            t('ai.call_log.load_error')
        rows.value = []
    } finally {
        loading.value = false
    }
}

function applyFilters() {
    const featureValue = featureFilter.value?.value ?? ''
    applied.value = {
        feature: featureValue as '' | AiFeatureKey,
        ...filters.value,
    }
    page.value = 1
    void load()
}

function changePage(next: number) {
    page.value = next
    void load()
}

onMounted(load)
</script>