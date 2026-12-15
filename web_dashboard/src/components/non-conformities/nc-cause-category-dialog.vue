<template>
    <div class="bg-white rounded-lg w-[500px] shadow-lg" test-id="nc-cause-category-modal">
        <Form @submit="handleSubmit">
            <div class="p-6 border-b border-neutral-200">
                <h2 class="text-lg">
                    {{
                        isEdit
                            ? t('nc.causeCategories.editTitle')
                            : t('nc.causeCategories.createTitle')
                    }}
                </h2>
            </div>
            <div class="p-6 space-y-4">
                <AppInputForm
                    name="name"
                    :label="t('nc.causeCategories.nameLabel')"
                    :placeholder="t('nc.causeCategories.nameLabel')"
                    :value="initialName"
                    :rules="(v: string) => (!v?.trim() ? t('nc.causeCategories.nameRequired') : true)"
                    required
                    test-id="nc-cause-category-name-input"
                />
                <AppInputForm
                    v-if="!isEdit"
                    name="key"
                    :label="t('nc.causeCategories.keyLabel')"
                    :placeholder="t('nc.causeCategories.keyLabel')"
                    :value="initialKey"
                    test-id="nc-cause-category-key-input"
                />
                <AppTextareaForm
                    name="description"
                    :placeholder="t('nc.causeCategories.descriptionLabel')"
                    :label="t('nc.causeCategories.descriptionLabel')"
                    :value="initialDescription"
                    test-id="nc-cause-category-description-input"
                />
                <label
                    v-if="isEdit"
                    class="flex items-center gap-2 text-sm"
                    for="nc-cause-category-active"
                >
                    <input
                        id="nc-cause-category-active"
                        type="checkbox"
                        v-model="active"
                        test-id="nc-cause-category-active-checkbox"
                    />
                    {{ t('nc.causeCategories.activeLabel') }}
                </label>
            </div>
            <div class="p-6 border-t border-neutral-200 flex justify-end gap-3">
                <AppButton button-style="secondary" type="button" test-id="nc-cause-category-cancel" @click="onClose">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton button-style="primary" type="submit" :loading="loading" test-id="nc-cause-category-submit">
                    {{ t('common.save') }}
                </AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppInputForm from '@/components/AppInputForm.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '@/components/AppButton.vue'
import type { NcCauseCategory } from './endpoints'

const props = defineProps<{
    isEdit?: boolean
    category?: NcCauseCategory
    onClose: () => void
    onSubmit: (data: {
        name: string
        key?: string
        description?: string
        active?: boolean
    }) => Promise<void>
}>()

const { t } = useI18n()
const loading = ref(false)
const active = ref(props.category?.active !== false)
const initialName = props.category?.name || ''
const initialKey = props.category?.key || ''
const initialDescription = props.category?.description || ''

const handleSubmit = async (values: Record<string, string>) => {
    loading.value = true
    try {
        await props.onSubmit({
            name: values.name,
            key: values.key?.trim() || undefined,
            description: values.description?.trim() || undefined,
            active: props.isEdit ? active.value : undefined,
        })
    } finally {
        loading.value = false
    }
}
</script>