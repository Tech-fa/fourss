<template>
    <dialog
        v-if="open"
        open
        class="fixed inset-0 z-50 m-auto max-w-md rounded-lg border border-neutral-200 bg-white p-6 shadow-lg"
        :aria-label="t('evidenceBinder.settings.title')"
    >
        <form name="evidence-binder-settings" @submit.prevent="save">
            <h2 class="text-lg font-semibold mb-4">{{ t('evidenceBinder.settings.title') }}</h2>
            <label class="block text-sm mb-4">
                {{ t('evidenceBinder.settings.stale_months_label') }}
                <input
                    v-model.number="months"
                    name="staleMonths"
                    type="number"
                    min="1"
                    max="60"
                    class="mt-1 w-full rounded border border-neutral-300 px-2 py-1"
                />
            </label>
            <div class="flex justify-end gap-2">
                <AppButton buttonStyle="secondary" type="button" @click="$emit('close')">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton buttonStyle="primary" type="submit" :disabled="saving">
                    {{ t('common.save') }}
                </AppButton>
            </div>
        </form>
    </dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'

const props = defineProps<{
    open: boolean
    initialMonths: number
    saving: boolean
}>()

const emit = defineEmits<{
    close: []
    save: [months: number]
}>()

const { t } = useI18n()
const months = ref(props.initialMonths)

watch(
    () => props.initialMonths,
    (v) => {
        months.value = v
    }
)

function save() {
    emit('save', months.value)
}
</script>