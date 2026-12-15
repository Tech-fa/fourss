<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <div class="p-4 space-y-4">
            <div>
                <h1 class="text-lg">{{ t('purge.title') }}</h1>
                <p class="text-sm text-neutral-600">{{ t('purge.subtitle') }}</p>
            </div>
            <div class="flex gap-2 border-b border-neutral-200">
                <button
                    type="button"
                    class="px-3 py-2 text-sm"
                    :class="tab === 'records' ? 'border-b-2 border-primary font-medium' : ''"
                    @click="tab = 'records'"
                >
                    {{ t('purge.tab_records') }}
                </button>
                <button
                    type="button"
                    class="px-3 py-2 text-sm"
                    :class="tab === 'log' ? 'border-b-2 border-primary font-medium' : ''"
                    @click="tab = 'log'"
                >
                    {{ t('purge.tab_log') }}
                </button>
            </div>
            <div v-if="tab === 'records'" class="bg-white border border-neutral-200 rounded-md p-4 space-y-3">
                <label class="block text-sm font-medium text-neutral-700">
                    {{ t('purge.type_label') }}
                </label>
                <Select2
                    v-model="selectedType"
                    :values="typeValues"
                    :placeholder="t('purge.type_label')"
                    :display="(item: { label: string }) => item.label"
                    test-id="purge-type-select"
                />
                <input
                    v-model="search"
                    type="search"
                    class="w-full border border-neutral-200 rounded-md px-3 py-2 text-sm"
                    :placeholder="t('purge.search')"
                    :aria-label="t('purge.search')"
                />
                <table class="min-w-full text-sm">
                    <thead>
                        <tr class="text-left border-b">
                            <th class="p-2">
                                <input
                                    type="checkbox"
                                    :aria-label="t('purge.select_all')"
                                    :checked="allSelected"
                                    @change="toggleAll"
                                />
                            </th>
                            <th class="p-2">{{ t('purge.col_title') }}</th>
                            <th class="p-2">{{ t('purge.col_updated') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in rows" :key="row.id" class="border-b">
                            <td class="p-2">
                                <input v-model="selectedIds" type="checkbox" :value="row.id" :aria-label="row.title" />
                            </td>
                            <td class="p-2">{{ row.title }}</td>
                            <td class="p-2">{{ formatDate(row.updatedAt) }}</td>
                        </tr>
                    </tbody>
                </table>
                <Can subject="purge" :actions="['delete']">
                    <AppButton
                        button-style="danger"
                        test-id="purge-submit-button"
                        :disabled="!selectedIds.length"
                        @click="openConfirm"
                    >
                        {{ t('purge.purge_button') }}
                    </AppButton>
                </Can>
                <div v-if="results.length" class="space-y-1">
                    <p class="font-medium text-sm">{{ t('purge.col_result') }}</p>
                    <div v-for="r in results" :key="r.id" class="text-sm">
                        {{ r.id }} — {{ t(`purge.result_${r.status}`) }}
                        <span v-if="r.reasonKey"> ({{ r.reasonKey }})</span>
                    </div>
                </div>
            </div>
            <div v-else class="bg-white border border-neutral-200 rounded-md p-4">
                <table class="min-w-full text-sm">
                    <thead>
                        <tr class="text-left border-b">
                            <th class="p-2">{{ t('purge.type_label') }}</th>
                            <th class="p-2">{{ t('purge.col_title') }}</th>
                            <th class="p-2">{{ t('purge.col_purged_at') }}</th>
                            <th class="p-2">{{ t('purge.col_files_removed') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="entry in logRows" :key="entry.id" class="border-b">
                            <td class="p-2">{{ entry.recordType }}</td>
                            <td class="p-2">{{ entry.titleSnapshot }}</td>
                            <td class="p-2">{{ formatDate(entry.purgedAt) }}</td>
                            <td class="p-2">{{ entry.filesRemoved }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { useDialog } from '@/stores/dialog'
import { useToast } from '@/stores/notification'
import { apiGet, apiPost } from '@/util/api'
import PurgeConfirmDialog from './purge-confirm-dialog.vue'
import { purgeEndpoints } from './endpoints'

type PurgeType = { type: string; labelKey: string }
type DeletedRow = { id: string; title: string; updatedAt: number }
type PurgeResult = { id: string; status: string; reasonKey?: string }
type LogRow = {
  id: string
  recordType: string
  titleSnapshot: string
  purgedAt: number
  filesRemoved: number
}

const { t } = useI18n()
const authStore = useAuthStore()
const dialog = useDialog()
const toast = useToast()

const tab = ref<'records' | 'log'>('records')
const types = ref<PurgeType[]>([])
const selectedType = ref('')
const rows = ref<DeletedRow[]>([])
const selectedIds = ref<string[]>([])
const search = ref('')
const results = ref<PurgeResult[]>([])
const logRows = ref<LogRow[]>([])

const crumbs = computed(() => [
  { name: t('purge.title'), path: '/admin/purge', icon: 'fa-solid fa-trash-can' },
])

const typeValues = computed(() =>
  types.value.map((item) => ({
    value: item.type,
    label: t(`purge.types.${item.type}`, item.type),
  })),
)

const allSelected = computed(
  () => rows.value.length > 0 && selectedIds.value.length === rows.value.length,
)

const formatDate = (ms: number) => new Date(ms).toLocaleString()

const loadTypes = async () => {
  types.value = await apiGet<PurgeType[]>(purgeEndpoints.types, authStore)
  if (!selectedType.value && types.value[0]) {
    selectedType.value = types.value[0].type
  }
}

const loadRows = async () => {
  if (!selectedType.value) return
  const data = await apiGet<{ items: DeletedRow[] }>(
    `${purgeEndpoints.deleted(selectedType.value)}?page=1&perPage=100&search=${encodeURIComponent(search.value)}`,
    authStore,
  )
  rows.value = data.items
  selectedIds.value = []
}

const loadLog = async () => {
  const data = await apiGet<{ items: LogRow[] }>(`${purgeEndpoints.log}?page=1&perPage=100`, authStore)
  logRows.value = data.items
}

const toggleAll = (event: Event) => {
  const checked = (event.target as HTMLInputElement).checked
  selectedIds.value = checked ? rows.value.map((r) => r.id) : []
}

const runPurge = async (reason: string) => {
  try {
    results.value = await apiPost<PurgeResult[]>(
      purgeEndpoints.purge(selectedType.value),
      { ids: selectedIds.value, reason },
      authStore,
    )
    toast.showToast(t('common.success'), t('purge.toast_purged'), 'success')
    dialog.closeDialog()
    await loadRows()
    await loadLog()
  } catch {
    toast.showToast(t('common.error'), t('purge.toast_failed'), 'error')
  }
}

const openConfirm = () => {
  dialog.openDialog(PurgeConfirmDialog, {
    count: selectedIds.value.length,
    onCancel: dialog.closeDialog,
    onConfirm: (reason: string) => runPurge(reason),
  })
}

watch([selectedType, search], () => {
  void loadRows()
})

onMounted(async () => {
  try {
    await loadTypes()
    await loadRows()
    await loadLog()
  } catch {
    toast.showToast(t('common.error'), t('purge.toast_load_failed'), 'error')
  }
})
</script>