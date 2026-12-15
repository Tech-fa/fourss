<template>
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div
            class="bg-white rounded-lg shadow-lg p-6 w-full max-w-md"
            role="dialog"
            aria-label="Verify action"
            test-id="verify-action-dialog"
        >
            <h3 class="text-lg font-semibold mb-4">{{ t('immediateActions.verifyDialogTitle') }}</h3>
            <label class="block text-sm text-neutral-600 mb-1" for="verify-evidence-seen">
                {{ t('immediateActions.evidenceSeenLabel') }}
            </label>
            <textarea
                id="verify-evidence-seen"
                v-model="evidenceSeen"
                name="evidenceSeen"
                class="w-full border border-neutral-300 rounded-md p-2 text-sm"
                rows="4"
                test-id="verify-action-evidence"
            />
            <div class="flex justify-end gap-2 mt-4">
                <AppButton type="button" buttonStyle="secondary" @click="emit('close')">
                    {{ t('common.cancel') }}
                </AppButton>
                <AppButton
                    type="button"
                    buttonStyle="danger"
                    :loading="rejectLoading"
                    :disabled="verifyLoading"
                    test-id="verify-action-reject"
                    @click="emit('reject', rejectionReason)"
                >
                    {{ t('immediateActions.reject') }}
                </AppButton>
                <AppButton
                    type="button"
                    buttonStyle="primary"
                    :loading="verifyLoading"
                    :disabled="verifyDisabled"
                    test-id="verify-action-submit"
                    @click="emit('verify', evidenceSeen.trim())"
                >
                    {{ t('immediateActions.verify') }}
                </AppButton>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'

defineProps<{
    open: boolean
    verifyLoading?: boolean
    rejectLoading?: boolean
}>()

const emit = defineEmits<{
    close: []
    verify: [note: string]
    reject: [reason: string]
}>()

const { t } = useI18n()
const evidenceSeen = ref('')
const rejectionReason = ref('')

const verifyDisabled = computed(() => evidenceSeen.value.trim().length < 10)

defineExpose({ verifyDisabled })
</script>