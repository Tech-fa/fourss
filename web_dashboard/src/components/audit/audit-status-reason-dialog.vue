<template>
    <div
        id="audit-status-reason-dialog"
        class="bg-white rounded-lg shadow-lg w-full max-w-lg text-start"
        :dir="locale === 'ar' ? 'rtl' : 'ltr'"
    >
        <div class="p-6 border-b">
            <div class="flex items-center justify-between">
                <h2 class="text-lg font-medium">{{ title }}</h2>
                <button type="button" class="text-neutral-400 hover:text-neutral-600" :aria-label="t('common.cancel')" @click="onCancel">
                    <i class="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>
        </div>
        <form class="p-6 space-y-4" @submit.prevent="submit">
            <p v-if="message" class="text-sm text-neutral-700">{{ message }}</p>
            <div>
                <label class="block text-sm mb-1" for="audit-status-reason">{{ t('audit.status_dialog.reason_label') }} <span class="text-red-700">*</span></label>
                <AppTextarea
                    id="audit-status-reason"
                    v-model:model="reason"
                    :placeholder="t('audit.status_dialog.reason_placeholder')"
                    test-id="status-reason-input"
                />
            </div>
            <template v-if="mode === 'postpone'">
                <div>
                    <label class="block text-sm mb-1" for="postpone-new-start">{{ t('audit.status_dialog.new_start_label') }} <span class="text-red-700">*</span></label>
                    <AppInput id="postpone-new-start" v-model="newStartDateTime" type="datetime-local" hide-icon test-id="postpone-new-start" />
                </div>
                <div>
                    <label class="block text-sm mb-1" for="postpone-new-end">{{ t('audit.status_dialog.new_end_label') }}</label>
                    <AppInput
                        id="postpone-new-end"
                        v-model="newEndDateTime"
                        type="datetime-local"
                        hide-icon
                        :min="newStartDateTime || undefined"
                        test-id="postpone-new-end"
                    />
                </div>
            </template>
            <p v-if="error" class="text-red-600 text-sm">{{ error }}</p>
            <div class="pt-2 flex justify-end gap-3">
                <AppButton type="button" button-style="secondary" @click="onCancel">{{ t('common.cancel') }}</AppButton>
                <AppButton type="submit" button-style="primary" :loading="loading" test-id="status-dialog-confirm">
                    {{ confirmLabel }}
                </AppButton>
            </div>
        </form>
    </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import AppInput from '../AppInput.vue'
import AppTextarea from '../AppTextarea.vue'

export type AuditStatusDialogMode = 'postpone' | 'cancel' | 'reopen'

const props = defineProps<{
    mode: AuditStatusDialogMode
    onConfirm: (payload: {
        reason: string
        newStartDate?: number
        newEndDate?: number
    }) => void | Promise<void>
    onCancel: () => void
}>()

const { t, locale } = useI18n()
const reason = ref('')
const newStartDateTime = ref('')
const newEndDateTime = ref('')
const loading = ref(false)
const error = ref('')

const title = computed(() => {
    if (props.mode === 'postpone') return t('audit.status_dialog.title_postpone')
    if (props.mode === 'cancel') return t('audit.status_dialog.title_cancel')
    return t('audit.status_dialog.title_reopen')
})

const message = computed(() => {
    if (props.mode === 'postpone') return t('audit.status_dialog.hint_postpone')
    if (props.mode === 'cancel') return t('audit.status_dialog.hint_cancel')
    return t('audit.status_dialog.hint_reopen')
})

const confirmLabel = computed(() => {
    if (props.mode === 'postpone') return t('audit.status_dialog.confirm_postpone')
    if (props.mode === 'cancel') return t('audit.status_dialog.confirm_cancel')
    return t('audit.status_dialog.confirm_reopen')
})

const submit = async () => {
    error.value = ''
    const trimmed = reason.value.trim()
    if (!trimmed) {
        error.value = t('audit.status_dialog.error_reason_required')
        return
    }
    if (props.mode === 'postpone') {
        if (!newStartDateTime.value) {
            error.value = t('audit.status_dialog.error_start_required')
            return
        }
        const startMs = new Date(newStartDateTime.value).getTime()
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        if (startMs <= today.getTime()) {
            error.value = t('audit.status_dialog.error_start_future')
            return
        }
    }
    loading.value = true
    try {
        await props.onConfirm({
            reason: trimmed,
            newStartDate:
                props.mode === 'postpone' && newStartDateTime.value
                    ? new Date(newStartDateTime.value).getTime()
                    : undefined,
            newEndDate:
                props.mode === 'postpone' && newEndDateTime.value
                    ? new Date(newEndDateTime.value).getTime()
                    : undefined
        })
    } finally {
        loading.value = false
    }
}
</script>