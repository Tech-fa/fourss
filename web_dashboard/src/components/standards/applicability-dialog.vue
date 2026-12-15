<template>
    <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        role="dialog"
        aria-modal="true"
        :aria-label="t('standardsLibrary.applicability.title')"
    >
        <form
            class="w-full max-w-lg rounded-lg bg-white p-6 shadow-lg"
            name="clause-applicability"
            @submit.prevent="submit"
        >
            <h2 class="text-lg font-semibold text-neutral-900">
                {{ t('standardsLibrary.applicability.title') }}
            </h2>
            <p class="mt-2 text-sm text-neutral-600">
                {{ t('standardsLibrary.applicability.intro', { number: clauseNumber }) }}
            </p>
            <div class="mt-4 flex items-center gap-2">
                <label class="text-sm font-medium text-neutral-800" for="applicable-toggle">
                    {{ t('standardsLibrary.applicability.applicable_label') }}
                </label>
                <input
                    id="applicable-toggle"
                    v-model="applicable"
                    type="checkbox"
                    name="applicable"
                    class="h-4 w-4"
                />
            </div>
            <div v-if="!applicable" class="mt-4">
                <label class="block text-sm text-neutral-600 mb-1" for="justification">
                    {{ t('standardsLibrary.applicability.justification_label') }}
                </label>
                <textarea
                    id="justification"
                    v-model="justification"
                    name="justification"
                    rows="4"
                    class="w-full rounded-lg border border-neutral-300 p-2 text-sm"
                    :placeholder="t('standardsLibrary.applicability.justification_placeholder')"
                />
            </div>
            <div class="mt-6 flex justify-end gap-2">
                <AppButton type="button" buttonStyle="secondary" @click="emit('close')">
                    {{ t('common.cancel') }}
                </AppButton>
                <button
                    type="submit"
                    class="rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50"
                    :disabled="saveDisabled || saving"
                >
                    {{ t('common.save') }}
                </button>
            </div>
        </form>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'

const props = defineProps<{
    open: boolean
    clauseNumber: string
    initialApplicable: boolean
    initialJustification?: string
    saving?: boolean
}>()

const emit = defineEmits<{
    close: []
    save: [{ applicable: boolean; justification?: string }]
}>()

const { t } = useI18n()
const applicable = ref(props.initialApplicable)
const justification = ref(props.initialJustification ?? '')

watch(
    () => props.open,
    (isOpen) => {
        if (!isOpen) return
        applicable.value = props.initialApplicable
        justification.value = props.initialJustification ?? ''
    }
)

const saveDisabled = computed(() => {
    if (applicable.value) return false
    return justification.value.trim().length < 10
})

const submit = () => {
    if (saveDisabled.value) return
    emit('save', {
        applicable: applicable.value,
        justification: applicable.value ? undefined : justification.value.trim()
    })
}
</script>