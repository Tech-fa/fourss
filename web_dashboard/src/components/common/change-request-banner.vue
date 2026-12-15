<template>
    <section
        v-if="request"
        class="border border-amber-200 bg-amber-50 rounded-lg p-4 mb-4"
        aria-label="Pending action change request"
        test-id="action-change-request-banner"
    >
        <h3 class="text-sm font-semibold text-amber-900 mb-2">
            {{ t('actionChangeRequest.bannerTitle') }}
        </h3>
        <p class="text-sm text-amber-900">
            {{ summary }}
        </p>
        <p class="text-sm text-amber-800 mt-2">
            <span class="font-medium">{{ t('actionChangeRequest.reasonLabel') }}:</span>
            {{ request.reason }}
        </p>
        <div class="mt-3">
            <label class="block text-sm text-neutral-700 mb-1" for="acr-decision-note">
                {{ t('actionChangeRequest.decisionNoteLabel') }}
            </label>
            <AppInput
                id="acr-decision-note"
                v-model="decisionNote"
                name="decisionNote"
                hide-icon
                test-id="action-change-request-decision-note"
            />
        </div>
        <div class="flex gap-2 mt-3">
            <AppButton
                buttonStyle="success"
                :loading="approveLoading"
                test-id="action-change-request-approve"
                @click="decide('approved')"
            >
                {{ t('actionChangeRequest.approve') }}
            </AppButton>
            <AppButton
                buttonStyle="danger"
                :loading="rejectLoading"
                test-id="action-change-request-reject"
                @click="decide('rejected')"
            >
                {{ t('actionChangeRequest.reject') }}
            </AppButton>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import AppInput from '../AppInput.vue'
import {
    ACTION_CHANGE_REQUEST_ERROR_I18N_PREFIX,
    decideActionChangeRequest,
    type ActionChangeRequestResponse
} from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage, formatDateToDay } from '@/util/util'

const props = defineProps<{
    request: ActionChangeRequestResponse | null
}>()

const emit = defineEmits<{ (e: 'decided'): void }>()

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const decisionNote = ref('')
const approveLoading = ref(false)
const rejectLoading = ref(false)

const summary = computed(() => {
    if (!props.request) return ''
    if (props.request.type === 'due_date') {
        return t('actionChangeRequest.proposedDueDate', {
            date: props.request.proposedDueDate
                ? formatDateToDay(Number(props.request.proposedDueDate))
                : ''
        })
    }
    const name = props.request.proposedOwner
        ? `${props.request.proposedOwner.fname || ''} ${props.request.proposedOwner.lname || ''}`.trim()
        : ''
    return t('actionChangeRequest.proposedOwner', { name })
})

const decide = async (decision: 'approved' | 'rejected') => {
    if (!props.request) return
    const loading = decision === 'approved' ? approveLoading : rejectLoading
    loading.value = true
    try {
        await decideActionChangeRequest(
            props.request.id,
            { decision, note: decisionNote.value.trim() || undefined },
            authStore
        )
        toast.showToast(t('common.success'), t('actionChangeRequest.decidedSuccess'), 'success')
        emit('decided')
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(
                error?.response?.data,
                t,
                ACTION_CHANGE_REQUEST_ERROR_I18N_PREFIX
            ) || t('actionChangeRequest.decideError'),
            'error'
        )
    } finally {
        loading.value = false
    }
}
</script>