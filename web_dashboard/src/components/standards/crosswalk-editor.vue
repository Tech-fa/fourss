<template>
    <Breadcrumb :crumbs="breadcrumbCrumbs" />
    <main id="main-content" class="p-6">
        <h1 class="text-xl font-semibold mb-4">{{ t('standardsCrosswalks.crosswalks.title') }}</h1>
        <p class="text-sm text-neutral-600 mb-6">{{ t('standardsCrosswalks.crosswalks.purpose') }}</p>

        <form
            name="crosswalk-version-form"
            class="grid gap-4 md:grid-cols-2 mb-6"
            @submit.prevent="loadCrosswalks"
        >
            <label class="block text-sm">
                {{ t('standardsCrosswalks.crosswalks.source_version_label') }}
                <Select2
                    v-model="sourceVersion"
                    :values="versionOptions"
                    :placeholder="t('standardsCrosswalks.crosswalks.source_version_label')"
                    :display="versionLabel"
                    optional
                />
            </label>
            <label class="block text-sm">
                {{ t('standardsCrosswalks.crosswalks.target_version_label') }}
                <Select2
                    v-model="targetVersion"
                    :values="versionOptions"
                    :placeholder="t('standardsCrosswalks.crosswalks.target_version_label')"
                    :display="versionLabel"
                    optional
                />
            </label>
            <div />
            <AppButton buttonStyle="primary" type="submit">
                {{ t('standardsCrosswalks.crosswalks.load_button') }}
            </AppButton>
        </form>

        <form name="crosswalk-import-form" class="mb-8 flex flex-wrap items-end gap-3" @submit.prevent="runImport">
            <label class="text-sm">
                {{ t('standardsCrosswalks.crosswalks.import_file_label') }}
                <input
                    name="crosswalkCsv"
                    type="file"
                    accept=".csv,text/csv"
                    class="mt-1 block text-sm"
                    @change="onFile"
                />
            </label>
            <AppButton buttonStyle="secondary" type="submit" :disabled="!importFile">
                {{ t('standardsCrosswalks.crosswalks.import_button') }}
            </AppButton>
        </form>

        <div v-if="loading" class="flex justify-center py-8"><Spinner width="3" /></div>
        <p v-else-if="!rows.length" class="text-neutral-500">
            {{ t('standardsCrosswalks.crosswalks.empty') }}
        </p>
        <table v-else class="w-full text-sm border border-neutral-200">
            <thead class="bg-neutral-50">
                <tr>
                    <th class="p-2 text-left">{{ t('standardsCrosswalks.crosswalks.table_source') }}</th>
                    <th class="p-2 text-left">{{ t('standardsCrosswalks.crosswalks.table_target') }}</th>
                    <th class="p-2 text-left">{{ t('standardsCrosswalks.crosswalks.table_relation') }}</th>
                    <th class="p-2" />
                </tr>
            </thead>
            <tbody>
                <tr v-for="row in rows" :key="row.id" class="border-t border-neutral-100">
                    <td class="p-2">{{ row.sourceNumber }} — {{ row.sourceTitle }}</td>
                    <td class="p-2">{{ row.targetNumber }} — {{ row.targetTitle }}</td>
                    <td class="p-2">{{ row.relation }}</td>
                    <td class="p-2 text-right">
                        <Can subject="standard_crosswalks" :actions="['delete']">
                            <AppButton
                                buttonStyle="secondary"
                                type="button"
                                :aria-label="t('standardsCrosswalks.crosswalks.delete_button')"
                                @click="removeRow(row.id)"
                            >
                                {{ t('standardsCrosswalks.crosswalks.delete_button') }}
                            </AppButton>
                        </Can>
                    </td>
                </tr>
            </tbody>
        </table>
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Breadcrumb from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import Select2 from '../Select2.vue'
import Spinner from '../Spinner.vue'
import {
    deleteCrosswalk,
    fetchCrosswalks,
    fetchStandardsLibrary,
    importCrosswalkCsv,
    type CrosswalkRow
} from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()

const loading = ref(false)
const rows = ref<CrosswalkRow[]>([])
const sourceVersion = ref<{ id: string; label: string } | null>(null)
const targetVersion = ref<{ id: string; label: string } | null>(null)
const versionOptions = ref<{ id: string; label: string }[]>([])
const versionLabel = (v: { id: string; label: string }) => v?.label ?? ''
const importFile = ref<File | null>(null)

const breadcrumbCrumbs = computed(() => [
    { name: t('nav.standards'), path: '/plan/standards', icon: 'fa-solid fa-certificate' },
    { name: t('standardsCrosswalks.crosswalks.title'), path: '/plan/standards/crosswalks' }
])

onMounted(async () => {
    try {
        const library = await fetchStandardsLibrary(auth)
        versionOptions.value = library.flatMap((s) =>
            s.versions.map((v) => ({ id: v.id, label: `${s.name} — ${v.label}` }))
        )
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.crosswalk')
        toast.showToast(t('common.error'), raw, 'error')
    }
})

const loadCrosswalks = async () => {
    if (!sourceVersion.value?.id || !targetVersion.value?.id) return
    loading.value = true
    try {
        rows.value = await fetchCrosswalks(sourceVersion.value.id, targetVersion.value.id, auth)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.crosswalk')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        loading.value = false
    }
}

const onFile = (event: Event) => {
    const input = event.target as HTMLInputElement
    importFile.value = input.files?.[0] ?? null
}

const runImport = async () => {
    if (!importFile.value || !sourceVersion.value?.id || !targetVersion.value?.id) return
    try {
        await importCrosswalkCsv(
            importFile.value,
            sourceVersion.value.id,
            targetVersion.value.id,
            auth
        )
        toast.showToast(
            t('common.success'),
            t('standardsCrosswalks.crosswalks.import_success'),
            'success'
        )
        await loadCrosswalks()
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.crosswalk')
        toast.showToast(t('common.error'), raw, 'error')
    }
}

const removeRow = async (id: string) => {
    try {
        await deleteCrosswalk(id, auth)
        rows.value = rows.value.filter((r) => r.id !== id)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.crosswalk')
        toast.showToast(t('common.error'), raw, 'error')
    }
}
</script>