<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />

        <main id="main-content" class="flex-1 p-6">
            <header class="mb-6">
                <h2 class="text-3xl text-neutral-900">{{ t('inbox.title') }}</h2>
                <p class="mt-1 text-neutral-600">{{ t('inbox.subtitle') }}</p>
            </header>

            <div class="mb-4 space-y-3">
                <div
                    class="inline-flex flex-wrap gap-1 rounded-md border border-neutral-200 bg-white p-1"
                    role="group"
                    :aria-label="t('inbox.filters.kindLabel')"
                >
                    <button
                        v-for="chip in kindChips"
                        :key="chip.id"
                        type="button"
                        class="rounded px-3 py-1.5 text-sm"
                        :class="
                            kindFilter === chip.id
                                ? 'bg-neutral-900 text-white'
                                : 'text-neutral-700 hover:bg-neutral-100'
                        "
                        :aria-pressed="kindFilter === chip.id"
                        :data-testid="`inbox-kind-${chip.id}`"
                        @click="setKind(chip.id)"
                    >
                        {{ chip.label }}
                    </button>
                </div>

                <div
                    class="inline-flex rounded-md border border-neutral-200 bg-white p-1"
                    role="group"
                    :aria-label="t('inbox.filters.dueLabel')"
                >
                    <button
                        v-for="filter in dueFilters"
                        :key="filter.id"
                        type="button"
                        class="rounded px-3 py-1.5 text-sm"
                        :class="
                            dueFilter === filter.id
                                ? 'bg-neutral-900 text-white'
                                : 'text-neutral-700 hover:bg-neutral-100'
                        "
                        :aria-pressed="dueFilter === filter.id"
                        :data-testid="`inbox-due-${filter.id}`"
                        @click="setDue(filter.id)"
                    >
                        {{ filter.label }}
                    </button>
                </div>
            </div>

            <div v-if="loading" class="flex justify-center py-16" role="status">
                <Spinner width="2.5" />
            </div>

            <p
                v-else-if="items.length === 0"
                class="rounded-md border border-dashed border-neutral-300 bg-white px-4 py-10 text-center text-sm text-neutral-600"
                role="status"
            >
                {{ t('inbox.empty') }}
            </p>

            <ul v-else class="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
                <li v-for="item in items" :key="`${item.type}:${item.id}`">
                    <router-link
                        :to="item.route"
                        class="flex flex-col gap-2 px-4 py-4 hover:bg-neutral-50 sm:flex-row sm:items-center"
                        :data-testid="`inbox-item-${item.id}`"
                    >
                        <div class="min-w-0 flex-1">
                            <p class="font-medium text-neutral-900">{{ item.title }}</p>
                            <p v-if="item.context" class="text-sm text-neutral-600">
                                {{ item.context }}
                            </p>
                            <p class="text-xs text-neutral-500">
                                {{ sourceLabel(item.labelKey) }}
                            </p>
                        </div>
                        <div class="flex shrink-0 flex-wrap items-center gap-2">
                            <span
                                v-if="item.urgency"
                                class="rounded-full px-2 py-0.5 text-xs font-medium"
                                :class="urgencyClass(item.urgency)"
                            >
                                {{ urgencyLabel(item.urgency) }}
                            </span>
                            <span class="text-sm text-neutral-600">
                                {{
                                    item.dueDate
                                        ? formatDateToDay(Number(item.dueDate))
                                        : t('inbox.noDueDate')
                                }}
                            </span>
                        </div>
                    </router-link>
                </li>
            </ul>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '../breadCrums.vue'
import Spinner from '../Spinner.vue'
import { useAuthStore } from '@/stores/auth'
import { apiGet } from '@/util/api'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage, formatDateToDay } from '@/util/util'
import {
    INBOX_ERROR_I18N_PREFIX,
    type InboxItem,
    type InboxKind,
    type InboxListResponse
} from './endpoints'

const DAYS_SOON = 3
type KindFilter = 'all' | InboxKind
type DueFilter = 'all' | 'overdue' | 'due_soon'

const { t, te } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(false)
const items = ref<InboxItem[]>([])
const kindFilter = ref<KindFilter>('all')
const dueFilter = ref<DueFilter>('all')
let requestId = 0

const crumbs = computed(() => [{ name: t('inbox.title'), path: '/inbox' }])

const kindChips = computed(() => [
    { id: 'all' as const, label: t('inbox.filters.kind.all') },
    { id: 'action' as const, label: t('inbox.filters.kind.actions') },
    { id: 'approval' as const, label: t('inbox.filters.kind.approvals') },
    { id: 'acknowledgement' as const, label: t('inbox.filters.kind.acknowledgements') },
    { id: 'review' as const, label: t('inbox.filters.kind.reviews') },
    { id: 'training' as const, label: t('inbox.filters.kind.training') },
    { id: 'other' as const, label: t('inbox.filters.kind.other') }
])

const dueFilters = computed(() => [
    { id: 'all' as const, label: t('inbox.filters.due.all') },
    { id: 'overdue' as const, label: t('inbox.filters.due.overdue') },
    { id: 'due_soon' as const, label: t('inbox.filters.due.dueSoon') }
])

const sourceLabel = (key: string) => (te(key) ? t(key) : key)

const urgencyLabel = (urgency: NonNullable<InboxItem['urgency']>) => {
    if (urgency === 'overdue') return t('inbox.urgency.overdue')
    if (urgency === 'due_soon') return t('inbox.urgency.dueSoon')
    return t('inbox.urgency.scheduled')
}

const urgencyClass = (urgency: NonNullable<InboxItem['urgency']>) => {
    if (urgency === 'overdue') return 'bg-red-100 text-red-800'
    if (urgency === 'due_soon') return 'bg-amber-100 text-amber-900'
    return 'bg-emerald-100 text-emerald-800'
}

const setKind = (value: KindFilter) => {
    kindFilter.value = value
    void load()
}

const setDue = (value: DueFilter) => {
    dueFilter.value = value
    void load()
}

const load = async () => {
    const id = ++requestId
    loading.value = true
    try {
        const params: Record<string, string | number> = { days_soon: DAYS_SOON }
        if (kindFilter.value !== 'all') params.kind = kindFilter.value
        if (dueFilter.value !== 'all') params.due = dueFilter.value
        const response = await apiGet<InboxListResponse>('/inbox', authStore, params)
        if (id !== requestId) return
        items.value = response.items ?? []
    } catch (error: unknown) {
        if (id !== requestId) return
        items.value = []
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(
                (error as { response?: { data?: unknown } })?.response?.data,
                t,
                INBOX_ERROR_I18N_PREFIX
            ) || t('inbox.loadError'),
            'error'
        )
    } finally {
        if (id === requestId) loading.value = false
    }
}

onMounted(() => void load())
</script>