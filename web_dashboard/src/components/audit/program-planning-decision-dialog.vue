<template>
    <div class="bg-white rounded-lg p-6 w-[520px] max-w-full shadow-lg" test-id="planning-decision-dialog">
        <h3 class="text-lg font-medium mb-2 text-neutral-900">{{ title }}</h3>
        <p class="text-sm text-neutral-600 mb-4">{{ subtitle }}</p>
        <Form
            @submit="handleSubmit"
            @invalid-submit="
                () => {
                    showErrors = true
                }
            "
        >
            <div v-if="mode === 'override'" class="space-y-4 mb-4">
                <div>
                    <label class="block text-sm font-medium text-neutral-700 mb-2" for="planning-interval-select">
                        {{ t('audit.planning.decision_interval_label') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <Select2
                        id="planning-interval-select"
                        v-model="selectedInterval"
                        :values="intervalOptions"
                        :display="(v: { id: number; name: string }) => v?.name || ''"
                        :placeholder="t('audit.planning.decision_interval_placeholder')"
                        test-id="planning-interval-select"
                    />
                    <p v-if="showErrors && !selectedInterval" class="text-red-600 text-xs mt-1">
                        {{ t('audit.planning.decision_interval_required') }}
                    </p>
                </div>
                <AppTextareaForm
                    name="reason"
                    :label="t('audit.planning.decision_reason_label')"
                    :placeholder="t('audit.planning.decision_reason_placeholder')"
                    :rules="(v: string) => (!v?.trim() ? t('audit.planning.decision_reason_required') : true)"
                    required
                    rows="3"
                    test-id="planning-decision-reason"
                />
            </div>
            <p v-else class="text-sm text-neutral-700 mb-4">
                {{
                    t('audit.planning.accept_confirm', {
                        months: suggestion.suggestedIntervalMonths
                    })
                }}
            </p>
            <div class="flex justify-end gap-3 pt-2">
                <AppButton type="button" button-style="secondary" @click="onCancel?.()">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton type="submit" button-style="primary" :loading="loading" test-id="planning-decision-submit">
                    {{ t('common.confirm') }}
                </AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppButton from '../AppButton.vue'
import AppTextareaForm from '../AppTextareaForm.vue'
import Select2 from '../Select2.vue'
import type { AuditFrequencySuggestion } from './endpoints'

const props = defineProps<{
    mode: 'accept' | 'override'
    suggestion: AuditFrequencySuggestion
    loading?: boolean
    onConfirm?: (payload: { intervalMonths?: number; reason?: string }) => void | Promise<void>
    onCancel?: () => void
}>()

const { t } = useI18n()
const showErrors = ref(false)
const selectedInterval = ref<{ id: number; name: string }>()

const intervalOptions = computed(() =>
    Array.from({ length: 60 }, (_, i) => {
        const months = i + 1
        return {
            id: months,
            name: t('audit.planning.interval_months', { count: months })
        }
    })
)

const title = computed(() =>
    props.mode === 'override'
        ? t('audit.planning.override_title')
        : t('audit.planning.accept_title')
)

const subtitle = computed(() => {
    const name =
        props.suggestion.subjectType === 'site'
            ? props.suggestion.siteName || t('training.main.na')
            : props.suggestion.processName || t('training.main.na')
    return t('audit.planning.decision_for', { name })
})

const handleSubmit = (values: { reason?: string }) => {
    showErrors.value = true
    if (props.mode === 'override') {
        if (!selectedInterval.value) return
        if (!values.reason?.trim()) return
        void props.onConfirm?.({
            intervalMonths: selectedInterval.value.id,
            reason: values.reason.trim()
        })
        return
    }
    void props.onConfirm?.({})
}
</script>