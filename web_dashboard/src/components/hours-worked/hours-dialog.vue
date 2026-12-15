<template>
    <div class="bg-white rounded-lg w-[560px] shadow-lg" test-id="hours-worked-dialog">
        <Form @submit="handleSubmit" :initial-values="formData">
            <div class="p-6 border-b border-neutral-200">
                <div class="flex items-center justify-between">
                    <h2 class="text-lg">{{ dialogTitle }}</h2>
                    <button
                        type="button"
                        class="text-neutral-400 hover:text-neutral-600"
                        :aria-label="t('common.close')"
                        @click="onClose"
                    >
                        <i class="fa-solid fa-xmark text-xl" aria-hidden="true" />
                    </button>
                </div>
            </div>

            <div class="p-6 space-y-4" name="hours-worked-form" aria-label="Hours worked entry">
                <div>
                    <label class="text-sm font-medium text-neutral-700" for="hours-site-label">
                        {{ t('hours_worked.dialog.site_label') }}
                    </label>
                    <p id="hours-site-label" class="mt-1 text-neutral-900" test-id="hours-dialog-site">
                        {{ siteLabel }}
                    </p>
                </div>
                <div>
                    <label class="text-sm font-medium text-neutral-700" for="hours-period-label">
                        {{ t('hours_worked.dialog.period_label') }}
                    </label>
                    <p id="hours-period-label" class="mt-1 text-neutral-900" test-id="hours-dialog-period">
                        {{ period }}
                    </p>
                </div>
                <AppInputForm
                    name="employeeHours"
                    :label="t('hours_worked.dialog.employee_hours_label')"
                    type="number"
                    step="0.01"
                    min="0"
                    :placeholder="t('hours_worked.dialog.hours_placeholder')"
                    :rules="hoursRule"
                    :required="true"
                    test-id="hours-dialog-employee-hours"
                />
                <AppInputForm
                    name="contractorHours"
                    :label="t('hours_worked.dialog.contractor_hours_label')"
                    type="number"
                    step="0.01"
                    min="0"
                    :placeholder="t('hours_worked.dialog.hours_placeholder')"
                    :rules="hoursRule"
                    :required="true"
                    test-id="hours-dialog-contractor-hours"
                />
                <AppTextareaForm
                    name="note"
                    :label="t('hours_worked.dialog.note_label')"
                    :placeholder="t('hours_worked.dialog.note_placeholder')"
                    test-id="hours-dialog-note"
                />
            </div>

            <div class="p-6 border-t border-neutral-200 flex justify-end gap-3">
                <AppButton buttonStyle="secondary" type="button" @click="onClose">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton buttonStyle="primary" type="submit" :loading="loading">
                    {{ t('common.save_changes') }}
                </AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppInputForm from '@/components/AppInputForm.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '@/components/AppButton.vue'

const { t } = useI18n()

const props = defineProps<{
    siteLabel: string
    period: string
    loading?: boolean
    isEditMode?: boolean
    initialData?: {
        employeeHours?: number
        contractorHours?: number
        note?: string | null
    }
    onSubmit: (values: {
        employeeHours: string
        contractorHours: string
        note?: string | null
    }) => Promise<void>
    onClose: () => void
}>()

const formData = ref({
    employeeHours: String(props.initialData?.employeeHours ?? 0),
    contractorHours: String(props.initialData?.contractorHours ?? 0),
    note: props.initialData?.note ?? '',
})

watch(
    () => props.initialData,
    () => {
        formData.value = {
            employeeHours: String(props.initialData?.employeeHours ?? 0),
            contractorHours: String(props.initialData?.contractorHours ?? 0),
            note: props.initialData?.note ?? '',
        }
    },
    { immediate: true },
)

const dialogTitle = computed(() =>
    props.isEditMode
        ? t('hours_worked.dialog.title_edit')
        : t('hours_worked.dialog.title_add'),
)

const hoursRule = (value: string) => {
    if (value === undefined || value === null || value === '') {
        return t('hours_worked.dialog.hours_required')
    }
    if (!/^\d+(\.\d{1,2})?$/.test(String(value).trim())) {
        return t('hours_worked.dialog.hours_decimals')
    }
    const num = Number(value)
    if (!Number.isFinite(num) || num < 0) {
        return t('hours_worked.dialog.hours_required')
    }
    return true
}

const handleSubmit = async (values: Record<string, string>) => {
    await props.onSubmit({
        employeeHours: values.employeeHours,
        contractorHours: values.contractorHours,
        note: values.note?.trim() || null,
    })
}
</script>