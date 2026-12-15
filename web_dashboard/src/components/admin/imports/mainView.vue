<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <div class="p-4 space-y-4">
            <div>
                <h1 class="text-lg">{{ t('imports.title') }}</h1>
                <p class="text-sm text-neutral-600">{{ t('imports.subtitle') }}</p>
            </div>
            <form
                name="organization-csv-import"
                class="bg-white border border-neutral-200 rounded-md p-4 space-y-4"
                @submit.prevent
            >
                <div>
                    <label class="block text-sm font-medium text-neutral-700" for="import-kind-select">
                        {{ t('imports.kind_label') }}
                    </label>
                    <Select2
                        id="import-kind-select"
                        v-model="selectedKind"
                        :values="kindOptions"
                        :placeholder="t('imports.kind_label')"
                        :display="(item: KindOption) => item.label"
                        test-id="import-kind-select"
                    />
                </div>
                <p v-if="selectedKindDef" class="text-sm text-neutral-600">
                    {{ t('imports.columns_help') }}
                </p>
                <ul v-if="selectedKindDef" class="text-xs text-neutral-600 list-disc pl-5 space-y-1">
                    <li v-for="col in selectedKindDef.columns" :key="col.name">
                        <span class="font-mono">{{ col.name }}</span>
                        <span v-if="col.required">*</span>
                        — {{ col.description }}
                    </li>
                </ul>
                <div class="flex flex-wrap gap-2">
                    <AppButton
                        type="button"
                        button-style="secondary"
                        :class="{ 'opacity-50 pointer-events-none': !selectedKind }"
                        :loading="downloadingTemplate"
                        test-id="import-template-button"
                        @click="onDownloadTemplate"
                    >
                        {{ t('imports.template_button') }}
                    </AppButton>
                </div>
                <div>
                    <label class="block text-sm font-medium text-neutral-700 mb-2" for="import-csv-file">
                        {{ t('imports.file_label') }}
                    </label>
                    <FileUploader
                        v-model="selectedFile"
                        input-id="import-csv-file"
                        accept=".csv,text/csv"
                    />
                </div>
                <p v-if="batch" class="text-sm text-neutral-600">
                    {{
                        t('imports.preview.summary', {
                            file: batch.fileName,
                            rows: batch.rowCount,
                            errors: batch.errorCount
                        })
                    }}
                </p>
                <PreviewTable v-if="batch?.rows?.length" :rows="batch.rows" />
                <div v-if="batch?.summary" class="text-sm">
                    {{
                        t('imports.commit.summary', {
                            created: batch.summary.created,
                            updated: batch.summary.updated,
                            unchanged: batch.summary.unchanged
                        })
                    }}
                </div>
                <div class="flex flex-wrap gap-2">
                    <Can subject="imports" :actions="['create']">
                        <AppButton
                            type="button"
                            button-style="primary"
                            test-id="import-commit-button"
                            :class="{ 'opacity-50 pointer-events-none': !canCommit }"
                            :loading="committing"
                            @click="onCommit"
                        >
                            {{ t('imports.commit_button') }}
                        </AppButton>
                        <AppButton
                            type="button"
                            button-style="secondary"
                            test-id="import-discard-button"
                            :class="{
                                'opacity-50 pointer-events-none':
                                    !batch || batch.status !== 'preview'
                            }"
                            :loading="discarding"
                            @click="onDiscard"
                        >
                            {{ t('imports.discard_button') }}
                        </AppButton>
                    </Can>
                </div>
            </form>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import FileUploader from '@/components/FileUploader.vue'
import Select2 from '@/components/Select2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import PreviewTable from './preview-table.vue'
import {
    commitImportBatch,
    discardImportBatch,
    downloadImportTemplate,
    fetchImportKinds,
    previewImportFile,
    type ImportBatch,
    type ImportKind
} from './endpoints'

type KindOption = { kind: string; label: string }

const { t } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const toast = useToast()

const kinds = ref<ImportKind[]>([])
const selectedKind = ref<KindOption | null>(null)
const selectedFile = ref<File | null>(null)
const batch = ref<ImportBatch | null>(null)
const downloadingTemplate = ref(false)
const committing = ref(false)
const discarding = ref(false)
const previewing = ref(false)

const crumbs = computed(() => [
    { name: t('nav.admin'), path: '/admin/users' },
    { name: t('imports.title'), path: '/admin/imports' }
])

const kindOptions = computed<KindOption[]>(() =>
    kinds.value.map((k) => ({
        kind: k.kind,
        label: t(k.labelKey)
    }))
)

const selectedKindDef = computed(() =>
    kinds.value.find((k) => k.kind === selectedKind.value?.kind)
)

const canCommit = computed(
    () =>
        !!batch.value &&
        batch.value.status === 'preview' &&
        batch.value.errorCount === 0 &&
        batch.value.rowCount > 0 &&
        !committing.value
)

watch(selectedKind, () => {
    batch.value = null
    selectedFile.value = null
})

watch(selectedFile, async (file) => {
    if (!file || !selectedKind.value?.kind || previewing.value) return
    previewing.value = true
    try {
        batch.value = await previewImportFile(selectedKind.value.kind, file, auth)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.imports')
        toast.showToast(t('common.error'), raw, 'error')
        batch.value = null
    } finally {
        previewing.value = false
    }
})

onMounted(async () => {
    try {
        const res = await fetchImportKinds(auth)
        kinds.value = res.kinds
        const queryKind = typeof route.query.kind === 'string' ? route.query.kind : ''
        if (queryKind) {
            const def = kinds.value.find((k) => k.kind === queryKind)
            if (def) {
                selectedKind.value = { kind: def.kind, label: t(def.labelKey) }
            }
        }
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.imports')
        toast.showToast(t('common.error'), raw, 'error')
    }
})

const onDownloadTemplate = async () => {
    if (!selectedKind.value?.kind) return
    downloadingTemplate.value = true
    try {
        const blob = await downloadImportTemplate(selectedKind.value.kind, auth)
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `${selectedKind.value.kind}-template.csv`
        link.click()
        URL.revokeObjectURL(url)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.imports')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        downloadingTemplate.value = false
    }
}

const onCommit = async () => {
    if (!batch.value?.id || !canCommit.value) return
    committing.value = true
    try {
        const result = await commitImportBatch(batch.value.id, auth)
        batch.value = {
            ...batch.value,
            status: 'committed',
            summary: result.summary,
            committedAt: result.committedAt
        }
        toast.showToast(t('common.success'), t('imports.commit.success'), 'success')
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.imports')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        committing.value = false
    }
}

const onDiscard = async () => {
    if (!batch.value?.id) return
    discarding.value = true
    try {
        await discardImportBatch(batch.value.id, auth)
        batch.value = null
        selectedFile.value = null
        toast.showToast(t('common.success'), t('imports.discard.success'), 'success')
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.imports')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        discarding.value = false
    }
}
</script>