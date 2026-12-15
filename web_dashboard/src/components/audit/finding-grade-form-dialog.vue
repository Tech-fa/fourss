<template>
    <div class="bg-white rounded-lg p-6 w-[480px] shadow-lg" test-id="finding-grade-form-dialog">
        <h3 class="text-lg font-medium mb-4">
            {{ isEdit ? t('audit.finding_grades.edit_title') : t('audit.finding_grades.add_title') }}
        </h3>
        <Form
            @submit="submit"
            :initial-values="{
                name: initial?.name || '',
                colour: initial?.colour || '#dc2626'
            }"
        >
            <div class="space-y-4">
                <AppInputForm
                    name="name"
                    :label="t('audit.finding_grades.field_name')"
                    :placeholder="t('audit.finding_grades.field_name')"
                    :rules="(v: string) => (!v?.trim() ? t('audit.finding_grades.name_required') : true)"
                    :required="true"
                    test-id="finding-grade-name"
                />
                <div v-if="!isEdit" class="flex flex-col gap-2">
                    <label class="text-sm font-medium">{{ t('audit.finding_grades.field_category') }}</label>
                    <Select2
                        v-model="selectedCategory"
                        :values="categoryOptions"
                        :placeholder="t('audit.finding_grades.field_category')"
                        :display="(item: any) => item?.label || ''"
                    />
                </div>
                <AppInputForm
                    name="colour"
                    :label="t('audit.finding_grades.field_colour')"
                    :placeholder="t('audit.finding_grades.field_colour')"
                    :rules="(v: string) => (!v?.trim() ? t('audit.finding_grades.colour_required') : true)"
                    :required="true"
                    test-id="finding-grade-colour"
                />
            </div>
            <div class="flex justify-end gap-2 mt-6">
                <AppButton type="button" button-style="secondary" @click="onClose">{{ t('common.cancel') }}</AppButton>
                <AppButton type="submit" button-style="primary">{{ t('common.save') }}</AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import AppButton from '../AppButton.vue'
import AppInputForm from '../AppInputForm.vue'
import Select2 from '../Select2.vue'

const props = defineProps<{
    isEdit: boolean
    initial?: { name: string; category?: string; colour: string }
    lockCategory?: boolean
    onClose: () => void
    onSubmit: (data: any) => void | Promise<void>
}>()

const { t } = useI18n()

const selectedCategory = ref(
    props.initial?.category
        ? { id: props.initial.category, label: t(`audit.finding_grades.category.${props.initial.category}`) }
        : { id: 'NON_CONFORMITY', label: t('audit.finding_grades.category.NON_CONFORMITY') }
)

const categoryOptions = computed(() => [
    { id: 'NON_CONFORMITY', label: t('audit.finding_grades.category.NON_CONFORMITY') },
    { id: 'OBSERVATION', label: t('audit.finding_grades.category.OBSERVATION') },
    {
        id: 'OPPORTUNITY_FOR_IMPROVEMENT',
        label: t('audit.finding_grades.category.OPPORTUNITY_FOR_IMPROVEMENT')
    },
    { id: 'POSITIVE_PRACTICE', label: t('audit.finding_grades.category.POSITIVE_PRACTICE') }
])

const submit = (values: any) => {
    if (props.isEdit) {
        props.onSubmit({ name: values.name.trim(), colour: values.colour.trim() })
        return
    }
    props.onSubmit({
        name: values.name.trim(),
        colour: values.colour.trim(),
        category: selectedCategory.value?.id
    })
}
</script>