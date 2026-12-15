<template>
    <div class="bg-white border border-neutral-200 rounded-lg p-6" test-id="nc-extent-panel">
        <h3 class="text-lg text-neutral-900 mb-4">{{ t('nc.extent.title') }}</h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div test-id="nc-extent-status-field">
                <label class="block text-sm text-neutral-700 mb-2">{{
                    t('nc.extent.statusLabel')
                }}</label>
                <Select2
                    v-if="canEdit"
                    v-model="statusModel"
                    :values="extentStatusOptions"
                    :display="(o: ExtentOption) => o.label"
                    :placeholder="t('nc.extent.statusLabel')"
                    test-id="nc-extent-status-select"
                />
                <p v-else class="text-neutral-900">{{ extentStatusLabel(currentStatus) }}</p>
            </div>
        </div>

        <div v-if="descriptionRequired" class="mb-4" test-id="nc-extent-description-field">
            <label class="block text-sm text-neutral-700 mb-2">{{
                t('nc.extent.descriptionLabel')
            }}</label>
            <textarea
                v-if="canEdit"
                v-model="extentDescriptionLocal"
                rows="3"
                class="w-full border border-neutral-200 rounded-md px-3 py-2 text-sm"
                :placeholder="t('nc.extent.descriptionPlaceholder')"
                test-id="nc-extent-description-textarea"
            />
            <p v-else class="text-neutral-700 whitespace-pre-wrap">{{
                extentDescription || t('nc.details.notProvided')
            }}</p>
        </div>

        <div class="mt-6">
            <div class="flex items-center justify-between mb-3">
                <h4 class="text-base text-neutral-900">{{ t('nc.extent.riskReviewsTitle') }}</h4>
                <AppButton
                    v-if="canEdit"
                    button-style="secondary"
                    size="sm"
                    test-id="nc-extent-add-review-button"
                    @click="openAddReview"
                >
                    <i class="fa-solid fa-plus me-2"></i>{{ t('nc.extent.addReview') }}
                </AppButton>
            </div>
            <div v-if="!localReviews.length" class="text-sm text-neutral-500 italic">
                {{ t('nc.extent.noReviews') }}
            </div>
            <div v-else class="overflow-x-auto">
                <table class="min-w-full text-sm" test-id="nc-extent-reviews-table">
                    <thead>
                        <tr class="text-left text-neutral-600 border-b border-neutral-200">
                            <th class="py-2 pr-4 font-medium">{{ t('nc.extent.colAssessment') }}</th>
                            <th class="py-2 pr-4 font-medium">{{ t('nc.extent.colOutcome') }}</th>
                            <th class="py-2 pr-4 font-medium">{{ t('nc.extent.colNote') }}</th>
                            <th v-if="canEdit" class="py-2 font-medium">{{ t('nc.extent.colActions') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="review in localReviews"
                            :key="review.id"
                            class="border-b border-neutral-100"
                            :test-id="`nc-extent-review-${review.id}`"
                        >
                            <td class="py-2 pr-4">{{ review.riskAssessmentName || review.riskAssessmentId }}</td>
                            <td class="py-2 pr-4">{{ outcomeLabel(review.outcome) }}</td>
                            <td class="py-2 pr-4">{{ review.note || '—' }}</td>
                            <td v-if="canEdit" class="py-2">
                                <AppButton
                                    button-style="secondary"
                                    size="sm"
                                    :test-id="`nc-extent-review-delete-${review.id}`"
                                    :warn-before="t('nc.extent.deleteReviewConfirm')"
                                    @click="removeReview(review.id)"
                                >
                                    <i class="fa-solid fa-trash"></i>
                                </AppButton>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div v-if="canEdit" class="flex justify-end mt-6">
            <AppButton
                button-style="primary"
                :loading="savingExtent"
                test-id="nc-extent-save-button"
                @click="saveExtent"
            >
                {{ t('nc.extent.saveExtent') }}
            </AppButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Select2 from '@/components/Select2.vue'
import AppButton from '@/components/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import NcExtentReviewDialog from './nc-extent-review-dialog.vue'
import {
    NON_CONFORMITY_ERROR_I18N_PREFIX,
    deleteNcRiskAssessmentReview,
    updateNcExtent,
} from './endpoints'

export type NcRiskReviewRow = {
    id: string
    riskAssessmentId: string
    riskAssessmentName?: string
    outcome: string
    note?: string | null
}

type ExtentOption = { id: string; label: string }

const EXTENT_STATUSES = [
    'not_assessed',
    'none_found',
    'exists_elsewhere',
    'could_occur_elsewhere',
] as const

const props = defineProps<{
    ncId: string
    canEdit: boolean
    extentStatus?: string
    extentDescription?: string | null
    reviews?: NcRiskReviewRow[]
}>()

const emit = defineEmits<{
    updated: []
}>()

const { t, te } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()

const extentDescriptionLocal = ref(props.extentDescription || '')
const savingExtent = ref(false)
const localReviews = ref<NcRiskReviewRow[]>(props.reviews || [])
const currentStatus = ref(props.extentStatus || 'not_assessed')

watch(
    () => props.reviews,
    (val) => {
        localReviews.value = val || []
    },
    { deep: true }
)

watch(
    () => props.extentDescription,
    (val) => {
        extentDescriptionLocal.value = val || ''
    }
)

watch(
    () => props.extentStatus,
    (val) => {
        currentStatus.value = val || 'not_assessed'
    }
)

const extentStatusOptions = computed<ExtentOption[]>(() =>
    EXTENT_STATUSES.map((id) => ({
        id,
        label: extentStatusLabel(id),
    }))
)

const statusModel = computed({
    get(): ExtentOption | null {
        return (
            extentStatusOptions.value.find((o) => o.id === currentStatus.value) ||
            extentStatusOptions.value[0]
        )
    },
    set(option: ExtentOption | null) {
        currentStatus.value = option?.id || 'not_assessed'
    },
})

const descriptionRequired = computed(
    () =>
        currentStatus.value === 'exists_elsewhere' ||
        currentStatus.value === 'could_occur_elsewhere'
)

function extentStatusLabel(status: string) {
    const key = `nc.extent.status.${status}`
    return te(key) ? t(key) : status
}

function outcomeLabel(outcome: string) {
    const key = `nc.extent.outcome.${outcome}`
    return te(key) ? t(key) : outcome
}

const saveExtent = async () => {
    savingExtent.value = true
    try {
        await updateNcExtent(
            props.ncId,
            {
                extentStatus: currentStatus.value,
                extentDescription: descriptionRequired.value
                    ? extentDescriptionLocal.value
                    : undefined,
            },
            authStore
        )
        toast.showToast(t('common.success'), t('nc.extent.saveSuccess'), 'success')
        emit('updated')
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, NON_CONFORMITY_ERROR_I18N_PREFIX) ||
                t('nc.extent.saveError'),
            'error'
        )
    } finally {
        savingExtent.value = false
    }
}

const removeReview = async (reviewId: string) => {
    try {
        await deleteNcRiskAssessmentReview(reviewId, authStore)
        localReviews.value = localReviews.value.filter((r) => r.id !== reviewId)
        toast.showToast(t('common.success'), t('nc.extent.reviewDeleted'), 'success')
        emit('updated')
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, NON_CONFORMITY_ERROR_I18N_PREFIX) ||
                t('nc.extent.reviewDeleteError'),
            'error'
        )
    }
}

const openAddReview = () => {
    dialog.openDialog(NcExtentReviewDialog, {
        ncId: props.ncId,
        onClose: dialog.closeDialog,
        onSuccess: () => emit('updated'),
    })
}
</script>