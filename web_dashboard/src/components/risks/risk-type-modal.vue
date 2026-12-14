<template>
    <div class="bg-white rounded-lg w-[500px] shadow-lg" test-id="risk-type-modal">
        <Form @submit="handleSubmit" :initial-values="initialValues" :key="formKey">
            <div class="p-6 border-b border-neutral-200">
                <div class="flex items-center justify-between">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('risks.risk_types.modal_title_edit')
                                : t('risks.risk_types.modal_title_add')
                        }}
                    </h2>
                    <button
                        type="button"
                        class="text-neutral-400 hover:text-neutral-600"
                        @click="onClose"
                        test-id="risk-type-modal-close"
                    >
                        <i class="fa-solid fa-xmark text-xl"></i>
                    </button>
                </div>
            </div>

            <div class="p-6 space-y-4">
                <AppInputForm
                    :ignoreBlur="true"
                    name="name"
                    :label="t('common.Name')"
                    type="text"
                    :placeholder="t('risks.risk_types.name_placeholder')"
                    :rules="(v: any) => (!v ? t('risks.risk_types.name_required') : true)"
                    :required="true"
                    test-id="risk-type-name-input"
                />
                <AppTextareaForm
                    name="description"
                    :label="t('common.Description')"
                    :placeholder="t('risks.risk_types.description_placeholder')"
                    test-id="risk-type-description-input"
                />
            </div>

            <div class="p-6 border-t border-neutral-200 flex justify-end gap-3">
                <AppButton buttonStyle="secondary" type="button" @click="onClose">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton buttonStyle="primary" type="submit" :loading="loading">
                    {{
                        isEditMode
                            ? t('risks.risk_types.modal_submit_edit')
                            : t('risks.risk_types.modal_submit_add')
                    }}
                </AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppInputForm from '@/components/AppInputForm.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '../AppButton.vue'
import type { RiskType } from '@/util/interfaces'

const { t } = useI18n()

const props = defineProps<{
    isEditMode?: boolean
    loading?: boolean
    initialData?: RiskType
    onSubmit: (values: { id?: string; name: string; description?: string }) => Promise<void>
    onClose: () => void
}>()

const initialValues = computed(() => ({
    name: props.initialData?.name,
    description: props.initialData?.description ?? ''
}))

const formKey = computed(() => props.initialData?.id ?? 'create')

const handleSubmit = async (values: any) => {
    await props.onSubmit({
        id: props.initialData?.id,
        name: values.name,
        description: values.description || undefined
    })
}
</script>
