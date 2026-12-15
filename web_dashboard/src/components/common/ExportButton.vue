<template>
    <div class="relative inline-block text-left">
        <button
            type="button"
            class="inline-flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-800 shadow-sm hover:bg-neutral-50 disabled:opacity-50"
            :aria-label="ariaLabel"
            :disabled="loading || formats.length === 0"
            :data-testid="testId"
            @click="onPrimaryClick"
        >
            <i class="fa-solid fa-download" aria-hidden="true" />
            <span>{{ buttonLabel }}</span>
        </button>
        <div
            v-if="showMenu"
            class="absolute right-0 z-20 mt-2 w-52 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black/5"
            role="menu"
            :aria-label="t('export.menuLabel')"
        >
            <button
                v-for="format in formats"
                :key="format"
                type="button"
                class="block w-full px-4 py-2 text-left text-sm text-neutral-800 hover:bg-neutral-50"
                role="menuitem"
                :aria-label="labelForFormat(format)"
                :data-testid="`export-format-${format}`"
                :disabled="loading"
                @click="runExport(format)"
            >
                {{ labelForFormat(format) }}
            </button>
        </div>
        <p v-if="errorMessage" class="mt-1 text-sm text-red-600" role="alert">
            {{ errorMessage }}
        </p>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { apiGet } from '@/util/api'
import { useAuthStore } from '@/stores/auth'
import { formatApiErrorMessage } from '@/util/util'
import { useToast } from '@/stores/notification'

export type ExportFormat = 'xlsx' | 'pdf'

const props = withDefaults(
    defineProps<{
        endpoint: string
        formats: ExportFormat[]
        filenameBase: string
        filterParams?: Record<string, string | number | boolean | undefined>
        testId?: string
    }>(),
    {
        filterParams: () => ({}),
        testId: 'export-button',
    }
)

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const loading = ref(false)
const errorMessage = ref('')
const showMenu = ref(false)

const ariaLabel = computed(() => t('export.buttonLabel'))
const buttonLabel = computed(() =>
    props.formats.length === 1 ? labelForFormat(props.formats[0]) : t('export.buttonLabel')
)

function labelForFormat(format: ExportFormat): string {
    if (format === 'xlsx') return t('export.toExcel')
    return t('export.toPdf')
}

function torontoDateStamp(): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Toronto',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date())
}

function onPrimaryClick() {
    if (props.formats.length === 1) {
        void runExport(props.formats[0])
        return
    }
    showMenu.value = !showMenu.value
}

async function runExport(format: ExportFormat) {
    showMenu.value = false
    loading.value = true
    errorMessage.value = ''
    try {
        const params: Record<string, string> = { format }
        for (const [key, value] of Object.entries(props.filterParams ?? {})) {
            if (value !== undefined && value !== null && value !== '') {
                params[key] = String(value)
            }
        }
        const blob = await apiGet<Blob>(
            props.endpoint,
            authStore,
            params,
            'blob'
        )
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = `${props.filenameBase}-${torontoDateStamp()}.${format}`
        anchor.click()
        URL.revokeObjectURL(url)
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        const raw = formatApiErrorMessage(err?.response?.data, t, 'errors.export')
        errorMessage.value = raw || t('export.failed')
        toast.showToast(t('common.error'), errorMessage.value, 'error')
    } finally {
        loading.value = false
    }
}
</script>