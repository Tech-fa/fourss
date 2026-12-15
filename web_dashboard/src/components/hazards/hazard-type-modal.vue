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
                <div v-if="!isEditMode" class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('hazards.hazard_types.parent_label') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <Select2
                        v-model="selectedParent"
                        :values="parentOptions || []"
                        :display="parentDisplay"
                        :placeholder="t('hazards.hazard_types.parent_placeholder')"
                        test-id="hazard-type-parent-select"
                    />
                </div>
                <AppInputForm
                    :ignoreBlur="true"
                    name="name"
                    :label="t('common.Name')"
                    type="text"
                    :placeholder="t('hazards.hazard_types.name_placeholder')"
                    :rules="(v: any) => (!v ? t('hazards.hazard_types.name_required') : true)"
                    :required="true"
                    :disabled="!!initialData?.isSystem"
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
import Select2 from '../Select2.vue'
import type { HazardType } from './endpoints'
import { displayHazardTypeName } from './hazard-type-utils'

const { t } = useI18n()

const props = defineProps<{
    isEditMode?: boolean
    loading?: boolean
    initialData?: HazardType
    parentOptions?: HazardType[]
    onSubmit: (values: { id?: string; name: string; parentId?: string }) => Promise<void>
    onClose: () => void
}>()

const selectedParent = ref<HazardType | null>(null)

const parentDisplay = (row?: HazardType | null) =>
    row ? displayHazardTypeName(row, t) : ''

const formData = ref({ name: props.initialData?.name })

watch(
    () => props.initialData,
    () => {
        formData.value = { name: props.initialData?.name }
    },
    { immediate: true }
)

const handleSubmit = async (values: any) => {
    if (!props.isEditMode && !selectedParent.value?.id) return
    await props.onSubmit({
        id: props.initialData?.id,
        name: values.name,
        parentId: props.isEditMode ? undefined : selectedParent.value?.id
    })
}
</script>
