<template>
    <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        role="dialog"
        aria-modal="true"
        :aria-label="t('standardsLibrary.corImport.title')"
    >
        <form
            class="w-full max-w-2xl rounded-lg bg-white p-6 shadow-lg"
            name="cor-question-import"
            @submit.prevent="submitImport"
        >
            <h2 class="text-lg font-semibold">{{ t('standardsLibrary.corImport.title') }}</h2>
            <p class="mt-2 text-sm text-neutral-600">{{ t('standardsLibrary.corImport.help') }}</p>
            <section class="mt-4 flex flex-wrap gap-2">
                <AppButton
                    type="button"
                    buttonStyle="secondary"
                    :loading="downloading"
                    @click="downloadTemplate"
                >
                    {{ t('standardsLibrary.corImport.template_button') }}
                </AppButton>
            </section>
            <div class="mt-4">
                <label class="mb-1 block text-sm text-neutral-600" for="cor-import-file">
                    {{ t('standardsLibrary.corImport.file_label') }}
                </label>
                <input
                    id="cor-import-file"
                    ref="fileInput"
                    name="corQuestionFile"
                    type="file"
                    accept=".csv,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                    class="text-sm"
                    @change="onFile"
                />
            </div>
            <div v-if="result" class="mt-6 space-y-3">
                <p class="text-sm font-medium">
                    {{
                        t('standardsLibrary.corImport.grand_total', {
                            loaded: result.grandTotal.loaded,
                            expected: result.grandTotal.expected
                        })
                    }}
                </p>
                <p class="text-sm text-neutral-600">
                    {{
                        t('standardsLibrary.corImport.summary', {
                            added: result.added,
                            updated: result.updated,
                            unchanged: result.unchanged
                        })
                    }}
                </p>
                <div class="max-h-48 overflow-auto rounded border border-neutral-200">
                    <table class="min-w-full text-left text-xs">
                        <thead class="bg-neutral-50">
                            <tr>
                                <th class="px-2 py-1" scope="col">
                                    {{ t('standardsLibrary.corImport.table_element') }}
                                </th>
                                <th class="px-2 py-1" scope="col">
                                    {{ t('standardsLibrary.corImport.table_expected') }}
                                </th>
                                <th class="px-2 py-1" scope="col">
                                    {{ t('standardsLibrary.corImport.table_loaded') }}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="row in result.elementTotals"
                                :key="row.number"
                                :class="
                                    row.loaded !== row.expected
                                        ? 'bg-red-50 text-red-900'
                                        : undefined
                                "
                            >
                                <td class="px-2 py-1 font-mono">{{ row.number }}</td>
                                <td class="px-2 py-1">{{ row.expected }}</td>
                                <td class="px-2 py-1">{{ row.loaded }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <ul v-if="rowErrors.length" class="list-disc space-y-1 pl-5 text-sm text-red-700">
                    <li v-for="(error, index) in rowErrors" :key="index">{{ error }}</li>
                </ul>
            </div>
            <div class="mt-6 flex justify-end gap-2">
                <AppButton type="button" buttonStyle="secondary" @click="emit('close')">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton
                    type="submit"
                    buttonStyle="primary"
                    :disabled="!selectedFile"
                    :loading="importing"
                >
                    {{ t('standardsLibrary.corImport.import_button') }}
                </AppButton>
            </div>
        </form>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import {
    downloadCorQuestionTemplate,
    importCorQuestions,
    type CorQuestionImportResult
} from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

defineProps<{ open: boolean }>()
const emit = defineEmits<{
    close: []
    imported: []
}>()

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()

const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)
const importing = ref(false)
const downloading = ref(false)
const result = ref<CorQuestionImportResult | null>(null)
const rowErrors = ref<string[]>([])

const onFile = (event: Event) => {
    result.value = null
    rowErrors.value = []
    selectedFile.value = (event.target as HTMLInputElement).files?.[0] ?? null
}

const downloadTemplate = async () => {
    downloading.value = true
    try {
        const blob = await downloadCorQuestionTemplate(auth)
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'cor-2020-questions-template.xlsx'
        link.click()
        URL.revokeObjectURL(url)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.standard')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        downloading.value = false
    }
}

const submitImport = async () => {
    if (!selectedFile.value) return
    importing.value = true
    rowErrors.value = []
    try {
        result.value = await importCorQuestions(selectedFile.value, auth)
        toast.showToast(t('common.success'), t('standardsLibrary.corImport.success'), 'success')
        emit('imported')
    } catch (error: any) {
        const body = error.response?.data
        const raw = formatApiErrorMessage(body, t, 'errors.standard')
        if (body?.params?.row) {
            rowErrors.value = [raw]
        } else {
            rowErrors.value = [raw]
        }
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        importing.value = false
    }
}
</script>