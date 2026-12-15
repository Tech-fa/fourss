<template>
    <div class="bg-white rounded-lg w-[560px] shadow-lg" test-id="job-role-dialog">
        <Form @submit="handleSubmit" :initial-values="formData">
            <div class="p-6 border-b border-neutral-200">
                <div class="flex items-center justify-between">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('job_roles.dialog.title_edit')
                                : t('job_roles.dialog.title_add')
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
                    :placeholder="t('common.Name')"
                    :rules="(v: string) => (!v ? t('job_roles.dialog.name_required') : true)"
                    required
                    test-id="job-role-name-input"
                />
                <AppTextareaForm
                    name="description"
                    :label="t('common.Description')"
                    :placeholder="t('common.Description')"
                    test-id="job-role-description"
                />
                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('job_roles.fields.category') }}
                    </label>
                    <Select2
                        v-model="selectedCategory"
                        :values="categoryOptions"
                        :display="(v: CategoryOption) => v.label"
                        :placeholder="t('job_roles.fields.category')"
                        test-id="job-role-category-select"
                    />
                </div>
                <div class="flex items-center gap-2">
                    <input
                        id="job-role-active"
                        type="checkbox"
                        v-model="active"
                        class="h-4 w-4 rounded border-neutral-300"
                        test-id="job-role-active-checkbox"
                    />
                    <label for="job-role-active" class="text-sm text-neutral-700">
                        {{ t('job_roles.fields.active') }}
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
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppInputForm from '@/components/AppInputForm.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import type { JobRole, JobRoleCategory } from './endpoints'

type CategoryOption = { id: JobRoleCategory; label: string }

const { t, locale } = useI18n()

const props = defineProps<{
    isEditMode?: boolean
    loading?: boolean
    initialData?: JobRole
    onSubmit: (values: {
        name: string
        description?: string | null
        category: JobRoleCategory
        active: boolean
    }) => Promise<void>
    onClose: () => void
}>()

const active = ref(props.initialData?.active ?? true)
const formData = ref({
    name: props.initialData?.name ?? '',
    description: props.initialData?.description ?? '',
})

const categoryOptions = computed((): CategoryOption[] => {
    void locale.value
    return [
        { id: 'worker', label: t('job_roles.categories.worker') },
        { id: 'manager_supervisor', label: t('job_roles.categories.manager_supervisor') },
    ]
})

const selectedCategory = ref<CategoryOption | null>(
    categoryOptions.value.find((c) => c.id === (props.initialData?.category || 'worker')) || null
)

watch(
    () => props.initialData,
    () => {
        formData.value = {
            name: props.initialData?.name ?? '',
            description: props.initialData?.description ?? '',
        }
        active.value = props.initialData?.active ?? true
        selectedCategory.value =
            categoryOptions.value.find((c) => c.id === (props.initialData?.category || 'worker')) ||
            categoryOptions.value[0]
    },
    { immediate: true }
)

const handleSubmit = async (values: Record<string, string>) => {
    await props.onSubmit({
        name: values.name,
        description: values.description || null,
        category: selectedCategory.value?.id || 'worker',
        active: active.value,
    })
}
</script>