<template>
    <div
        class="bg-white rounded-lg shadow-xl w-full max-w-lg min-w-[400px] overflow-y-auto"
        test-id="link-universal-control-modal"
    >
        <Form @submit="onSubmit">
            <div class="border-b border-neutral-200 px-6 py-4 flex items-center justify-between">
                <div class="text-lg text-neutral-900">
                    {{ t('risks.risk_detail.link_uc_modal_title') }}
                </div>
                <button
                    type="button"
                    class="text-neutral-400 hover:text-neutral-900 text-xl px-1"
                    @click="onCancel"
                    test-id="link-uc-modal-close"
                >
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <div class="px-6 py-6 space-y-4 h-[400px] overflow-y-auto">
                <p class="text-sm text-neutral-600">
                    {{ t('risks.risk_detail.link_uc_modal_hint') }}
                </p>

                <div>
                    <label class="block text-sm text-neutral-900 mb-2">
                        {{ t('risks.risk_detail.link_uc_modal_label') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <Select2
                        v-model="selectedControl"
                        :values="availableControls"
                        :display="(val: UniversalControl) => val?.name || ''"
                        :placeholder="t('risks.risk_detail.link_uc_modal_placeholder')"
                        :loading="loadingControls"
                        test-id="link-uc-select"
                    />
                </div>
            </div>

            <div class="border-t border-neutral-200 px-6 py-4 flex justify-end gap-3">
                <AppButton
                    buttonStyle="secondary"
                    type="button"
                    @click="onCancel"
                    test-id="link-uc-cancel"
                >
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton
                    buttonStyle="primary"
                    type="submit"
                    :loading="submitting"
                    test-id="link-uc-submit"
                >
                    {{ t('risks.risk_detail.link_uc_modal_submit') }}
                </AppButton>
            </div>
        </Form>
    </div>
</template>

<script setup lang="ts">
// @ts-nocheck
import { computed, onMounted, ref } from 'vue'
import { Form } from 'vee-validate'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import { getUniversalControls, type UniversalControl } from '@/components/controls/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const props = defineProps<{
    linkedUniversalControlIds: string[]
    onCancel: () => void
    onSave: (universalControlId: string) => Promise<void>
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const submitting = ref(false)
const loadingControls = ref(false)
const universalControls = ref<UniversalControl[]>([])
const selectedControl = ref<UniversalControl | null>(null)

const availableControls = computed(() =>
    universalControls.value.filter(
        (control) => !props.linkedUniversalControlIds.includes(control.id)
    )
)

const onCancel = () => {
    props.onCancel()
}

const loadControls = async () => {
    loadingControls.value = true
    try {
        universalControls.value = await getUniversalControls(authStore, { status: 'ALL' })
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.standard') ||
                t('risks.risk_detail.toast_link_uc_load_failed'),
            'error'
        )
    } finally {
        loadingControls.value = false
    }
}

const onSubmit = async () => {
    if (!selectedControl.value?.id) {
        toast.showToast(t('common.error'), t('risks.risk_detail.link_uc_modal_required'), 'error')
        return
    }
    submitting.value = true
    try {
        await props.onSave(selectedControl.value.id)
    } finally {
        submitting.value = false
    }
}

onMounted(loadControls)
</script>
