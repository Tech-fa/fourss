<template>
    <Form
        @submit="saveRange"
        ref="formRef"
        id="modal"
        class="bg-white rounded-lg shadow-lg w-80"
        test-id="range-modal"
    >
        <div id="modal-header" class="p-6 border-b">
            <div class="flex items-center justify-between gap-3">
                <h2 class="text-lg text-start flex-1 min-w-0" test-id="range-modal-title">
                    {{
                        props.existingRange
                            ? t('risks.add_range.title_edit')
                            : t('risks.add_range.title_add')
                    }}
                </h2>
                <button
                    @click="onCancel"
                    class="text-neutral-400 hover:text-neutral-600 shrink-0"
                    type="button"
                    test-id="close-range-modal-button"
                    :aria-label="t('common.cancel')"
                >
                    <i class="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>
        </div>

        <div id="modal-content" class="p-6">
            <AppInputForm
                name="title"
                hideBorderError
                ignoreBlur
                :label="t('risks.add_range.range_title_label')"
                :placeholder="t('risks.add_range.range_title_placeholder')"
                :rules="titleRule"
                :value="range.title"
                required
                testID="range-title-input"
            />
            <div class="flex items-center gap-2 mt-6 flex-wrap">
                <label for="color" class="text-sm text-neutral-600 text-start">{{
                    t('risks.add_range.range_color_label')
                }}</label>
                <input
                    id="color"
                    name="color"
                    type="color"
                    v-model="range.color"
                    required
                    test-id="range-color-input"
                />
            </div>
        </div>
        <div id="modal-footer" class="p-6 border-t bg-neutral-50 rounded-b-lg">
            <div class="flex justify-end gap-3 rtl:justify-start">
                <AppButton
                    @click="onCancel"
                    buttonStyle="secondary"
                    type="button"
                    test-id="cancel-range-button"
                >
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton
                    buttonStyle="primary"
                    type="submit"
                    :loading="isSaving"
                    test-id="save-range-button"
                >
                    {{ t('risks.add_range.save') }}
                </AppButton>
            </div>
        </div>
    </Form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import AppInputForm from '../AppInputForm.vue'
import { apiPost, apiPut } from '../../util/api'
import type { RiskRange } from '../../util/interfaces'
import { useAuthStore } from '../../stores/auth'
import { Form } from 'vee-validate'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const formRef = ref()
const isSaving = ref(false)
const props = defineProps<{
    onCancel: () => void
    onSave: () => void
    existingRange?: RiskRange
}>()

const titleRule = (v: any) => (!v ? t('risks.add_range.range_title_required') : true)

const range = ref<RiskRange>({
    id: props.existingRange?.id || 0,
    title: props.existingRange?.title,
    color: props.existingRange?.color || '#000000'
})

const saveRange = async (values: any) => {
    if (isSaving.value) return

    isSaving.value = true
    try {
        const payload = {
            title: values.title,
            color: range.value.color
        }
        if (props.existingRange) {
            await apiPut(`/risks/ranges/${props.existingRange.id}`, payload, authStore)
            toast.showToast(t('common.success'), t('risks.add_range.toast_updated'), 'success')
        } else {
            await apiPost('/risks/ranges', payload, authStore)
            toast.showToast(t('common.success'), t('risks.add_range.toast_created'), 'success')
        }
        props.onSave()
    } catch (error: any) {
        console.error('Error saving range:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') || t('risks.add_range.toast_save_failed'),
            'error'
        )
    } finally {
        isSaving.value = false
    }
}
</script>
