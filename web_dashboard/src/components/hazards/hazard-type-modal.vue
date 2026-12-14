<template>
    <div class="bg-white rounded-lg w-[560px] shadow-lg" test-id="hazard-type-modal">
        <Form @submit="handleSubmit" :initial-values="formData">
            <div class="p-6 border-b border-neutral-200">
                <div class="flex items-center justify-between">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('hazards.hazard_types.modal_title_edit')
                                : t('hazards.hazard_types.modal_title_add')
                        }}
                    </h2>
                    <button
                        type="button"
                        class="text-neutral-400 hover:text-neutral-600"
                        @click="onClose"
                        test-id="hazard-type-modal-close"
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
                    :placeholder="t('hazards.hazard_types.name_placeholder')"
                    :rules="(v: any) => (!v ? t('hazards.hazard_types.name_required') : true)"
                    :required="true"
                    :disabled="!!initialData?.isDefault"
                    test-id="hazard-type-name-input"
                />
            </div>

            <div class="p-6 border-t border-neutral-200 flex justify-end gap-3">
                <AppButton buttonStyle="secondary" type="button" @click="onClose">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton buttonStyle="primary" type="submit" :loading="loading">
                    {{
                        isEditMode
                            ? t('hazards.hazard_types.modal_submit_edit')
                            : t('hazards.hazard_types.modal_submit_add')
                    }}
                </AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppInputForm from '@/components/AppInputForm.vue'
import AppButton from '../AppButton.vue'
import type { HazardType } from './endpoints'

const { t } = useI18n()

const props = defineProps<{
    isEditMode?: boolean
    loading?: boolean
    initialData?: HazardType
    onSubmit: (values: { id?: string; name: string }) => Promise<void>
    onClose: () => void
}>()

const formData = ref({ name: props.initialData?.name })

watch(
    () => props.initialData,
    () => {
        formData.value = { name: props.initialData?.name }
    },
    { immediate: true }
)

const handleSubmit = async (values: any) => {
    await props.onSubmit({
        id: props.initialData?.id,
        name: values.name
    })
}
</script>
