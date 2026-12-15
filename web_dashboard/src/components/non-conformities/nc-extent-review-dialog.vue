<template>
    <div class="bg-white rounded-lg w-[480px] shadow-lg" test-id="nc-extent-review-modal">
        <div class="p-6 border-b border-neutral-200">
            <h2 class="text-lg">{{ t('nc.extent.addReview') }}</h2>
        </div>
        <div class="p-6 space-y-4">
            <div>
                <label class="block text-sm text-neutral-700 mb-2">{{ t('nc.extent.colAssessment') }}</label>
                <SearcheableApiSelect2
                    v-model="selectedAssessment"
                    :results="assessmentResults"
                    :placeholder="t('nc.extent.assessmentPlaceholder')"
                    :display="(a: RiskAssessment) => a?.name || ''"
                    :change-query="searchAssessments"
                    test-id="nc-extent-review-assessment-select"
                />
            </div>
            <div>
                <label class="block text-sm text-neutral-700 mb-2">{{ t('nc.extent.colOutcome') }}</label>
                <Select2
                    v-model="selectedOutcome"
                    :values="outcomeOptions"
                    :display="(o: OutcomeOption) => o.label"
                    :placeholder="t('nc.extent.colOutcome')"
                    test-id="nc-extent-review-outcome-select"
                />
            </div>
            <div>
                <label class="block text-sm text-neutral-700 mb-2">{{ t('nc.extent.colNote') }}</label>
                <textarea
                    v-model="note"
                    rows="2"
                    class="w-full border border-neutral-200 rounded-md px-3 py-2 text-sm"
                    test-id="nc-extent-review-note-input"
                />
            </div>
        </div>
        <div class="p-6 border-t border-neutral-200 flex justify-end gap-3">
            <AppButton button-style="secondary" type="button" test-id="nc-extent-review-cancel" @click="onClose">
                {{ t('common.cancel') }}
            </AppButton>
            <AppButton
                button-style="primary"
                :loading="submitting"
                test-id="nc-extent-review-submit"
                @click="submit"
            >
                {{ t('common.save') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '@/components/Select2.vue'
import AppButton from '@/components/AppButton.vue'
import SearcheableApiSelect2 from '@/components/SearcheableApiSelect2.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { getRiskAssessments } from '@/components/risks/endpoints'
import type { RiskAssessment } from '@/util/interfaces'
import { formatApiErrorMessage } from '@/util/util'
import {
    NON_CONFORMITY_ERROR_I18N_PREFIX,
    createNcRiskAssessmentReview,
} from './endpoints'

type OutcomeOption = { id: string; label: string }

const OUTCOMES = ['no_change', 'updated', 'risk_added'] as const

const props = defineProps<{
    ncId: string
    onClose: () => void
    onSuccess: () => void
}>()

const { t, te } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const assessmentResults = ref<RiskAssessment[]>([])
const selectedAssessment = ref<RiskAssessment | null>(null)
const selectedOutcome = ref<OutcomeOption | null>(null)
const note = ref('')
const submitting = ref(false)

const outcomeOptions = computed<OutcomeOption[]>(() =>
    OUTCOMES.map((id) => {
        const key = `nc.extent.outcome.${id}`
        return { id, label: te(key) ? t(key) : id }
    })
)

const searchAssessments = async (query: string) => {
    try {
        const resp = await getRiskAssessments(authStore, {
            search: query?.trim() || undefined,
            perPage: 25,
            page: 1,
        })
        assessmentResults.value = resp?.data || []
    } catch {
        assessmentResults.value = []
    }
}

const submit = async () => {
    if (!selectedAssessment.value?.id || !selectedOutcome.value?.id) {
        toast.showToast(t('common.error'), t('nc.extent.reviewValidation'), 'error')
        return
    }
    submitting.value = true
    try {
        await createNcRiskAssessmentReview(
            props.ncId,
            {
                riskAssessmentId: String(selectedAssessment.value.id),
                outcome: selectedOutcome.value.id,
                note: note.value.trim() || undefined,
            },
            authStore
        )
        toast.showToast(t('common.success'), t('nc.extent.reviewAdded'), 'success')
        props.onSuccess()
        props.onClose()
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, NON_CONFORMITY_ERROR_I18N_PREFIX) ||
                t('nc.extent.reviewAddError'),
            'error'
        )
    } finally {
        submitting.value = false
    }
}
</script>