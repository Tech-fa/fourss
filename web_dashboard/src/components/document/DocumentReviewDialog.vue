<template>
    <div class="bg-white rounded-lg w-[520px] max-w-[95vw] shadow-lg" test-id="document-review-dialog">
        <div class="p-6 border-b border-neutral-200">
            <h2 class="text-lg font-semibold">{{ t('document.review.dialog.title') }}</h2>
            <p class="text-sm text-neutral-600 mt-1">{{ documentTitle }}</p>
        </div>
        <form
            id="document-periodic-review-form"
            name="document-periodic-review-form"
            class="p-6 space-y-4"
            @submit.prevent="submit"
        >
            <fieldset class="space-y-2">
                <legend class="block text-sm font-medium text-neutral-700">
                    {{ t('document.review.dialog.outcome_label') }}
                </legend>
                <label class="flex items-center gap-2 text-sm">
                    <input
                        v-model="outcome"
                        type="radio"
                        name="review-outcome"
                        value="no_change"
                        test-id="document-review-outcome-no-change"
                    />
                    {{ t('document.review.dialog.outcome_no_change') }}
                </label>
                <label class="flex items-center gap-2 text-sm">
                    <input
                        v-model="outcome"
                        type="radio"
                        name="review-outcome"
                        value="revise"
                        test-id="document-review-outcome-revise"
                    />
                    {{ t('document.review.dialog.outcome_revise') }}
                </label>
            </fieldset>
            <div>
                <label class="block text-sm font-medium text-neutral-700 mb-1" for="review-comment">
                    {{ t('document.review.dialog.comment_label') }}
                </label>
                <textarea
                    id="review-comment"
                    v-model="comment"
                    rows="3"
                    class="w-full border border-neutral-200 rounded-md px-3 py-2 text-sm"
                    test-id="document-review-comment"
                />
            </div>
            <div v-if="outcome === 'revise'">
                <label class="block text-sm font-medium text-neutral-700 mb-1" for="review-reason">
                    {{ t('document.review.dialog.reason_label') }}
                </label>
                <textarea
                    id="review-reason"
                    v-model="reason"
                    rows="2"
                    class="w-full border border-neutral-200 rounded-md px-3 py-2 text-sm"
                    test-id="document-review-reason"
                />
            </div>
        </form>
        <div class="p-6 border-t border-neutral-200 flex justify-end gap-3">
            <AppButton
                button-style="secondary"
                type="button"
                test-id="document-review-cancel"
                @click="onCancel"
            >
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton
                button-style="primary"
                type="submit"
                form="document-periodic-review-form"
                :loading="submitting"
                test-id="document-review-submit"
            >
                {{ t('document.review.dialog.submit') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    DOCUMENT_REVIEW_ERROR_I18N_PREFIX,
    createDocumentReview,
} from './endpoints'

const props = defineProps<{
    documentId: string
    documentTitle?: string
    onCancel: () => void
    onSuccess: () => void
}>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const outcome = ref<'no_change' | 'revise'>('no_change')
const comment = ref('')
const reason = ref('')
const submitting = ref(false)

const submit = async () => {
    if (!comment.value.trim()) {
        toast.showToast(t('common.error'), t('document.review.dialog.comment_required'), 'error')
        return
    }
    if (outcome.value === 'revise' && !reason.value.trim()) {
        toast.showToast(t('common.error'), t('document.review.dialog.reason_required'), 'error')
        return
    }
    submitting.value = true
    try {
        await createDocumentReview(
            props.documentId,
            {
                outcome: outcome.value,
                comment: comment.value.trim(),
                reason: outcome.value === 'revise' ? reason.value.trim() : undefined,
            },
            authStore,
        )
        toast.showToast(t('common.success'), t('document.review.dialog.success'), 'success')
        props.onSuccess()
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, DOCUMENT_REVIEW_ERROR_I18N_PREFIX) ||
                t('document.review.dialog.failed'),
            'error',
        )
    } finally {
        submitting.value = false
    }
}
</script>