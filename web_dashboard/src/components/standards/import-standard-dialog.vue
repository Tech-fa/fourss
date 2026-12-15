<template>
    <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        role="dialog"
        aria-modal="true"
        :aria-label="t('standardsLibrary.import.title')"
    >
        <form
            class="w-full max-w-lg rounded-lg bg-white p-6 shadow-lg"
            name="import-standard"
            @submit.prevent="submit"
        >
            <h2 class="text-lg font-semibold">{{ t('standardsLibrary.import.title') }}</h2>
            <p class="mt-2 text-sm text-neutral-600">{{ t('standardsLibrary.import.help') }}</p>
            <div class="mt-4">
                <label class="block text-sm text-neutral-600 mb-1" for="standard-import-file">
                    {{ t('standardsLibrary.import.file_label') }}
                </label>
                <input
                    id="standard-import-file"
                    ref="fileInput"
                    name="standardFile"
                    type="file"
                    accept="application/json,.json"
                    class="text-sm"
                    @change="onFile"
                />
            </div>
            <div class="mt-6 flex justify-end gap-2">
                <AppButton type="button" buttonStyle="secondary" @click="emit('close')">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton type="submit" buttonStyle="primary" :disabled="!parsed" :loading="loading">
                    {{ t('standardsLibrary.import.submit') }}
                </AppButton>
            </div>
        </form>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'

defineProps<{ open: boolean; loading?: boolean }>()
const emit = defineEmits<{
    close: []
    import: [Record<string, unknown>]
}>()

const { t } = useI18n()
const parsed = ref<Record<string, unknown> | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const onFile = async (event: Event) => {
    const file = (event.target as HTMLInputElement).files?.[0]
    if (!file) {
        parsed.value = null
        return
    }
    const text = await file.text()
    parsed.value = JSON.parse(text) as Record<string, unknown> as Record<string, unknown>
}

const submit = () => {
    if (!parsed.value) return
    emit('import', parsed.value)
}
</script>