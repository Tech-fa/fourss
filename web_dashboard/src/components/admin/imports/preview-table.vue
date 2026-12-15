<template>
    <table class="min-w-full text-sm" data-testid="import-preview-table">
        <thead>
            <tr class="text-left border-b">
                <th class="p-2" scope="col">{{ t('imports.preview.col_row') }}</th>
                <th class="p-2" scope="col">{{ t('imports.preview.col_column') }}</th>
                <th class="p-2" scope="col">{{ t('imports.preview.col_message') }}</th>
            </tr>
        </thead>
        <tbody>
            <tr
                v-for="(line, index) in lines"
                :key="`${line.row}-${index}`"
                class="border-b"
                :class="line.kind === 'error' ? 'bg-red-50' : undefined"
            >
                <td class="p-2 font-mono">{{ line.row }}</td>
                <td class="p-2">
                    <span v-if="line.kind === 'error'">{{ line.column }}</span>
                    <span v-else class="text-neutral-500">—</span>
                </td>
                <td class="p-2">
                    <span v-if="line.kind === 'error'">{{ errorMessage(line.code) }}</span>
                    <span v-else class="text-green-800">{{ t('imports.preview.row_ok') }}</span>
                </td>
            </tr>
        </tbody>
    </table>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ImportRowResult } from './endpoints'
import { buildPreviewLines } from './preview-lines'

const props = defineProps<{
    rows: ImportRowResult[]
}>()

const { t, te } = useI18n()

const lines = computed(() => buildPreviewLines(props.rows))

function errorMessage(code: string) {
    const key = `errors.imports.${code}`
    if (te(key)) return t(key)
    return code
}
</script>