<template>
    <div class="bg-white rounded-lg w-[560px] shadow-lg" test-id="site-area-dialog">
        <Form @submit="handleSubmit" :initial-values="formData">
            <div class="p-6 border-b border-neutral-200">
                <div class="flex items-center justify-between">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('sites.areas.dialog_title_edit')
                                : t('sites.areas.dialog_title_add')
                        }}
                    </h2>
                    <button type="button" class="text-neutral-400 hover:text-neutral-600" @click="onClose">
                        <i class="fa-solid fa-xmark text-xl"></i>
                    </button>
                </div>
            </div>

            <div class="p-6 space-y-4">
                <AppInputForm
                    name="name"
                    :label="t('common.Name')"
                    type="text"
                    :placeholder="t('sites.areas.name_placeholder')"
                    :rules="(v: string) => (!v ? t('sites.areas.name_required') : true)"
                    :required="true"
                    test-id="site-area-name-input"
                />
                <AppTextareaForm
                    name="description"
                    :label="t('common.Description')"
                    :placeholder="t('sites.areas.description_placeholder')"
                    test-id="site-area-description"
                />
                <div class="flex items-center gap-2">
                    <input
                        id="site-area-active"
                        type="checkbox"
                        v-model="active"
                        class="h-4 w-4 rounded border-neutral-300"
                        test-id="site-area-active-checkbox"
                    />
                    <label for="site-area-active" class="text-sm text-neutral-700">
                        {{ t('sites.areas.label_active') }}
                    </label>
                </div>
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
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppInputForm from '@/components/AppInputForm.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '@/components/AppButton.vue'
import type { SiteArea } from './endpoints'

const { t } = useI18n()

const props = defineProps<{
    isEditMode?: boolean
    loading?: boolean
    initialData?: SiteArea
    onSubmit: (values: { name: string; description?: string | null; active: boolean }) => Promise<void>
    onClose: () => void
}>()

const active = ref(props.initialData?.active ?? true)
const formData = ref({
    name: props.initialData?.name ?? '',
    description: props.initialData?.description ?? '',
})

watch(
    () => props.initialData,
    () => {
        formData.value = {
            name: props.initialData?.name ?? '',
            description: props.initialData?.description ?? '',
        }
        active.value = props.initialData?.active ?? true
    },
    { immediate: true }
)

const handleSubmit = async (values: Record<string, string>) => {
    await props.onSubmit({
        name: values.name,
        description: values.description || null,
        active: active.value,
    })
}
</script>