<template>
    <BreadCrums :crumbs="crumbs" />
    <div id="content" class="pt-10 px-6" test-id="matrix-add-page">
        <div class="max-w-4xl mx-auto">
            <Form @submit="saveMatrix" ref="formRef" v-if="!loadingEntity">
                <div
                    id="matrix-form"
                    class="bg-white rounded-lg border border-neutral-200 p-6 space-y-6"
                >
                    <div v-if="!isEdit" class="space-y-3">
                        <Notice
                            v-if="factors.length < 2"
                            :description="t('risks.add_matrix.missing_factors_notice')"
                            level="warning"
                        />
                        <Notice
                            v-if="ranges.length < 2"
                            :description="t('risks.add_matrix.missing_ranges_notice')"
                            level="warning"
                        />
                    </div>
                    <div class="space-y-4">
                        <AppInputForm
                            name="name"
                            :label="t('risks.add_matrix.matrix_name_label')"
                            :placeholder="t('risks.add_matrix.matrix_name_placeholder')"
                            :rules="matrixNameRule"
                            :value="matrix.title"
                            required
                            test-id="matrix-name-input"
                        />
                    </div>
                    <div class="space-y-2">
                        <h2 class="text-sm text-start">{{ t('risks.add_matrix.review_period') }}</h2>
                        <Select2
                            v-model="matrix.review"
                            :placeholder="t('risks.add_matrix.review_placeholder')"
                            :values="Object.values(ReviewPeriod)"
                            :display="displayReviewPeriod"
                            test-id="review-period-select"
                        />
                    </div>

                    <div id="factors-section" class="space-y-4" test-id="factors-section">
                        <div class="flex justify-between items-center gap-3">
                            <h2 class="text-lg">{{ t('risks.add_matrix.factors_heading') }}</h2>
                            <button
                                type="button"
                                class="flex items-center gap-2 text-neutral-600 hover:text-neutral-800"
                                @click="openFactorSelector"
                                test-id="select-factor-button"
                            >
                                <i class="fa-solid fa-list"></i>
                                <span>{{ t('risks.add_matrix.add_factor') }}</span>
                            </button>
                        </div>

                        <div class="space-y-4">
                            <div
                                v-for="(factor, factorIndex) in selectedFactors"
                                :key="factor.id"
                                class="border border-neutral-200 rounded-lg p-4"
                                :test-id="`selected-factor-id-${factor.id}`"
                            >
                                <div class="flex justify-between items-start mb-4">
                                    <div class="flex items-center gap-4 flex-wrap">
                                        <h3 class="font-medium">{{ factor.title }}</h3>
                                        <div class="flex items-center gap-2">
                                            <label class="text-sm text-neutral-600">{{
                                                t('risks.add_matrix.weight_label')
                                            }}</label>
                                            <AppInput
                                                type="number"
                                                placeholder="1"
                                                v-model="factor.weight"
                                                :value="factor.weight || 1"
                                                :hide-icon="true"
                                                class="w-16"
                                                min="1"
                                                step="0.5"
                                                @change="
                                                    (e: any) =>
                                                        handleWeightChange(
                                                            factorIndex,
                                                            parseFloat(e.target.value)
                                                        )
                                                "
                                                :test-id="`factor-weight-id-${factor.id}`"
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        class="text-neutral-400 hover:text-neutral-600"
                                        @click="removeFactor(factorIndex)"
                                        :test-id="`remove-factor-id-${factor.id}`"
                                    >
                                        <i class="fa-solid fa-trash"></i>
                                    </button>
                                </div>
                                <div class="space-y-2">
                                    <div
                                        v-for="(scale, scaleIndex) in factor.scales"
                                        :key="scaleIndex"
                                        class="flex items-center gap-2"
                                    >
                                        <input
                                            type="checkbox"
                                            :id="`scale-${factorIndex}-${scaleIndex}`"
                                            v-model="scale.selected"
                                            class="rounded border-neutral-300"
                                            @change="distributeRangeValues"
                                            :test-id="`scale-checkbox-factor-${factor.id}-${scale.scale}`"
                                        />
                                        <label
                                            :for="`scale-${factorIndex}-${scaleIndex}`"
                                            class="flex flex-1 gap-2"
                                            :test-id="`scale-chip-factor-${factor.id}-${scale.scale}`"
                                        >
                                            <span>{{ scale.scaleName }}</span>
                                            <span class="text-neutral-500"
                                                >({{ scale.scale }})</span
                                            >
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div
                                v-if="selectedFactors.length === 0"
                                class="text-neutral-500 text-center py-4"
                                test-id="factors-empty-message"
                            >
                                {{ t('risks.add_matrix.factors_empty') }}
                            </div>
                        </div>
                    </div>

                    <div id="classification-ranges" class="space-y-4" test-id="ranges-section">
                        <div class="flex justify-between items-center gap-3">
                            <h2 class="text-lg">{{ t('risks.add_matrix.ranges_heading') }}</h2>
                            <button
                                v-if="selectedFactors.length > 1"
                                type="button"
                                class="flex items-center gap-2 text-neutral-600 hover:text-neutral-800"
                                @click="openRangeSelector"
                                test-id="select-range-button"
                            >
                                <i class="fa-solid fa-list"></i>
                                <span>{{ t('risks.add_matrix.add_range') }}</span>
                            </button>
                        </div>

                        <div class="space-y-4" v-if="selectedFactors.length > 1">
                            <p class="text-sm text-neutral-600 bg-blue-50 p-3 rounded text-start">
                                {{ t('risks.add_matrix.ranges_help_intro') }}
                                <span class="font-semibold" test-id="current-max-score">
                                    {{ t('risks.add_matrix.max_score_line', { score: maxScore }) }}
                                </span>
                                <br /><br />
                                <span class="text-xs block space-y-1">
                                    <span class="block">{{ t('risks.add_matrix.tip_reorder') }}</span>
                                    <span class="block">{{ t('risks.add_matrix.tip_weight') }}</span>
                                </span>
                            </p>

                            <div
                                v-for="(range, rangeIndex) in sortedRanges"
                                :key="range.id"
                                class="border border-neutral-200 rounded-lg p-4 transition-all duration-200"
                                :class="{
                                    'opacity-50': draggedIndex === rangeIndex,
                                    'border-blue-300 bg-blue-50':
                                        draggedIndex !== null && draggedIndex !== rangeIndex
                                }"
                                draggable="true"
                                @dragstart="handleDragStart(rangeIndex, $event)"
                                @dragover.prevent
                                @drop="handleDrop(rangeIndex, $event)"
                                @dragenter.prevent
                                @dragleave.prevent
                                :test-id="`range-row-id-${range.id}`"
                            >
                                <div class="flex justify-between items-start mb-4">
                                    <div class="flex items-center space-x-3">
                                        <div class="flex flex-col items-center space-y-1">
                                            <button
                                                type="button"
                                                class="text-neutral-400 hover:text-neutral-600 cursor-move p-1 rounded hover:bg-neutral-100 transition-colors"
                                                @mousedown="handleDragStart(rangeIndex, $event)"
                                                title="Drag to reorder"
                                            >
                                                <i class="fa-solid fa-grip-vertical"></i>
                                            </button>
                                            <span class="text-xs text-neutral-500 font-medium">{{
                                                rangeIndex + 1
                                            }}</span>
                                        </div>
                                        <h3 class="font-medium">{{ range.title }}</h3>
                                    </div>
                                    <button
                                        type="button"
                                        class="text-neutral-400 hover:text-neutral-600"
                                        @click="removeRange(rangeIndex)"
                                    >
                                        <i class="fa-solid fa-trash"></i>
                                    </button>
                                </div>
                                <div class="flex items-center space-x-3" :test-id="`range-boundary-id-${range.id}`">
                                    <AppInput
                                        label="Min Score"
                                        type="number"
                                        placeholder="Minimum"
                                        v-model="range.min"
                                        :value="range.min"
                                        :hide-icon="true"
                                        required
                                        :disabled="rangeIndex === 0"
                                        class="w-1/2"
                                        @change="
                                            (e: any) =>
                                                handleRangeMinChange(
                                                    rangeIndex,
                                                    parseFloat(e.target.value)
                                                )
                                        "
                                        :test-id="`range-min-id-${range.id}`"
                                    />
                                    <AppInput
                                        :label="t('risks.add_matrix.max_score_label')"
                                        type="number"
                                        :placeholder="t('risks.add_matrix.max_score_placeholder')"
                                        v-model="range.max"
                                        :value="range.max"
                                        :hide-icon="true"
                                        required
                                        :disabled="rangeIndex === sortedRanges.length - 1"
                                        class="w-1/2"
                                        @change="
                                            (e: any) =>
                                                handleRangeMaxChange(
                                                    rangeIndex,
                                                    parseFloat(e.target.value)
                                                )
                                        "
                                        :test-id="`range-max-id-${range.id}`"
                                    />
                                </div>
                            </div>

                            <div
                                v-if="selectedRanges.length === 0"
                                class="text-neutral-500 text-center py-4"
                                test-id="ranges-empty-message"
                            >
                                No ranges selected. Please add at least two ranges.
                            </div>
                        </div>
                        <div v-else>
                            <div
                                class="text-neutral-500 text-center py-4"
                                test-id="ranges-empty-message"
                            >
                                {{ t('risks.add_matrix.need_two_each') }}
                            </div>
                        </div>
                    </div>

                    <div id="threshold-settings" class="space-y-4">
                        <h2 class="text-lg">{{ t('risks.add_matrix.qc_heading') }}</h2>
                        <AppInputForm
                            name="threshold"
                            :label="t('risks.add_matrix.threshold_label')"
                            type="number"
                            :placeholder="t('risks.add_matrix.threshold_placeholder')"
                            :value="matrix.operationThreshold"
                            :help-text="t('risks.add_matrix.threshold_help')"
                            class="w-32"
                            test-id="qc-threshold-input"
                        />
                    </div>
                    <div test-id="matrix-ous-section">
                        <OrgsMatrix
                            :initialUnits="matrix.organizationUnits"
                            :updateMatrixUnits="updateSelectedUnits"
                            :isInitial="matrix.includeChildren"
                            :updateIncludeChildren="updateIncludeChildren"
                        />
                    </div>
                    <div class="flex justify-end gap-3 rtl:justify-start pt-6 border-t border-neutral-200">
                        <AppButton
                            buttonStyle="secondary"
                            :href="matrixSettingsHref"
                            test-id="cancel-matrix-button"
                        >
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton
                            buttonStyle="primary"
                            type="submit"
                            :loading="isSaving"
                            test-id="save-matrix-button"
                        >
                            {{ t('common.save_changes') }}
                        </AppButton>
                    </div>
                </div>
            </Form>
            <div v-else>
                <div class="flex justify-center items-center h-full">
                    <Spinner width="5" />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import AppInputForm from '../AppInputForm.vue'
import { apiGet, apiPost, apiPut } from '../../util/api'
import {
    ReviewPeriod,
    type OrganizationUnit,
    type RiskFactor,
    type RiskFactorScale,
    type RiskRange,
    type RiskRangeSetting,
    type RiskSetting
} from '../../util/interfaces'
import { useAuthStore } from '../../stores/auth'
import { Form } from 'vee-validate'
import { useToast } from '@/stores/notification'
import { useDialog } from '../../stores/dialog'
import FactorSelector from './factor-selector.vue'
import RangeSelector from './range-selector.vue'
import AppInput from '../AppInput.vue'
import Select2 from '../Select2.vue'
import OrgsMatrix from './orgs-matrix.vue'
import Spinner from '../Spinner.vue'
import Notice from '../Notice.vue'
import { formatApiErrorMessage } from '@/util/util'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()
const formRef = ref()

const id = route.params.id as string
const isEdit = !!id
const processId = computed(() => resolveProcessId(route))
const matrixSettingsHref = computed(() =>
    processId.value ? riskPaths.settings(processId.value, 1) : PROCESS_ROOT
)

const crumbs = computed(() => {
    void locale.value
    return riskCrumbs(t, processId.value, [
        {
            name: t('risks.settings.breadcrumb_settings'),
            path: matrixSettingsHref.value,
            icon: 'fa-solid fa-gear'
        },
        {
            name: isEdit ? t('risks.add_matrix.breadcrumb_edit') : t('risks.add_matrix.breadcrumb_add'),
            path: processId.value
                ? isEdit
                    ? riskPaths.matrixEdit(processId.value, id)
                    : riskPaths.matrix(processId.value)
                : PROCESS_ROOT,
            icon: 'fa-solid fa-plus'
        }
    ])
})

const matrixNameRule = (v: any) => (!v ? t('risks.add_matrix.matrix_name_required') : true)

const displayReviewPeriod = (v: any) => {
    if (!v) return ''
    const key = `risks.add_matrix.period_${String(v).toLowerCase()}`
    return t(key)
}

const loadingEntity = ref(!!id)
const isSaving = ref(false)

// Define types for our local state
type SelectedScale = RiskFactorScale & { selected: boolean }
type SelectedFactor = RiskFactor & { scales: SelectedScale[]; weight: number }
type SelectedRange = RiskRange & { min: number; max: number; selected?: boolean; order: number }

// Update the RiskSetting interface to include description

// Main matrix data
const matrix = ref<RiskSetting>({
    id: 0,
    title: undefined,
    riskFactorScales: [],
    riskRanges: [],
    operationThreshold: 0,
    organizationUnits: [],
    review: ReviewPeriod.MONTHLY,
    includeChildren: false
})

// Selected factors and ranges
const selectedFactors = ref<SelectedFactor[]>([])
const selectedRanges = ref<SelectedRange[]>([])

// Available factors and ranges for selection
const availableFactors = ref<(RiskFactor & { selected: boolean })[]>([])
const availableRanges = ref<(RiskRange & { selected: boolean })[]>([])
const factors = ref<RiskFactor[]>([])
const ranges = ref<RiskRange[]>([])

const updateSelectedUnits = (units: OrganizationUnit[]) => {
    matrix.value.organizationUnits = units
}
const updateIncludeChildren = (includeChildren: boolean) => {
    matrix.value.includeChildren = includeChildren
}
// Open factor selector dialog and load available factors
const openFactorSelector = async () => {
    try {
        // Load factors if not already loaded
        if (availableFactors.value.length === 0) {
            const response = await apiGet<RiskFactor[]>('/risks/factors', authStore)
            availableFactors.value = response.map((factor) => ({
                ...factor,
                selected: false
            }))
        } else {
            // Reset selection state
            availableFactors.value.forEach((factor) => {
                factor.selected = false
            })
        }

        dialog.openDialog(FactorSelector, {
            factors: availableFactors.value,
            selectedFactorIds: selectedFactors.value.map((f) => f.id),
            onReload: reloadFactors,
            onSelect: (selectedIds: number[]) => {
                // Mark selected factors
                availableFactors.value.forEach((factor) => {
                    factor.selected = selectedIds.includes(factor.id)
                })
                addSelectedFactors()
                dialog.closeDialog()
            },
            onCancel: () => {
                dialog.closeDialog()
            }
        })
    } catch (error: any) {
        console.error('Error fetching factors:', error)
        toast.showToast(t('common.error'), formatApiErrorMessage(error?.response?.data, t, 'errors.risk') || t('risks.add_matrix.toast_fetch_factors'), 'error')
    }
}

// Open range selector dialog and load available ranges
const openRangeSelector = async () => {
    try {
        // Load ranges if not already loaded
        if (availableRanges.value.length === 0) {
            const response = await apiGet<RiskRange[]>('/risks/ranges', authStore)
            availableRanges.value = response.map((range) => ({
                ...range,
                selected: false,
                minScore: 0,
                maxScore: 0
            }))
        } else {
            // Reset selection state
            availableRanges.value.forEach((range) => {
                range.selected = false
            })
        }

        dialog.openDialog(RangeSelector, {
            ranges: availableRanges.value,
            selectedRangeIds: selectedRanges.value.map((r) => r.id),
            onReload: reloadRanges,
            onSelect: (selectedIds: number[]) => {
                // Mark selected ranges
                availableRanges.value.forEach((range) => {
                    range.selected = selectedIds.includes(range.id)
                })
                addSelectedRanges()
                dialog.closeDialog()
            },
            onCancel: () => {
                dialog.closeDialog()
            }
        })
    } catch (error: any) {
        console.error('Error fetching ranges:', error)
        toast.showToast(t('common.error'), formatApiErrorMessage(error?.response?.data, t, 'errors.risk') || t('risks.add_matrix.toast_fetch_ranges'), 'error')
    }
}

// Add a function to calculate the maximum possible score and update range values
const calculateMaxScore = () => {
    // Get all selected scales from all factors
    const selectedScales = selectedFactors.value.reduce((count, factor) => {
        return count + (factor.scales as SelectedScale[]).filter((scale) => scale.selected).length
    }, 0)

    // Calculate maximum possible score by multiplying the highest scale value from each factor by its weight
    const maxPossibleScore = selectedFactors.value.reduce((total, factor) => {
        const highestScale = Math.max(
            ...(factor.scales as SelectedScale[])
                .filter((scale) => scale.selected)
                .map((scale) => scale.scale)
        )
        const factorWeight = factor.weight || 1
        return total * (highestScale || 1) * factorWeight
    }, 1)

    return { maxPossibleScore, selectedScales }
}

// Distribute range values based on the maximum possible score
const distributeRangeValues = () => {
    if (selectedFactors.value.length < 2 || selectedRanges.value.length < 2) {
        return
    }
    console.log('distributeRangeValues')

    const { maxPossibleScore } = calculateMaxScore()

    // Sort ranges by order to ensure proper distribution
    const sortedRanges = [...selectedRanges.value].sort((a, b) => (a.order || 0) - (b.order || 0))

    // Calculate how many points each range should cover (approximately)
    // We need to distribute maxPossibleScore + 1 integer points (0 to maxPossibleScore)
    // across the ranges, ensuring each range has at least 1 integer point
    const totalPoints = maxPossibleScore + 1
    const rangeCount = sortedRanges.length

    // Each range needs at least 1 point, and we need a gap of 1 between ranges
    const pointsNeededForGaps = rangeCount - 1
    const pointsNeededForRanges = rangeCount

    // Points available for distribution
    const distributionPoints = Math.max(
        0,
        totalPoints - pointsNeededForGaps - pointsNeededForRanges
    )
    const pointsPerRange = Math.floor(distributionPoints / rangeCount)
    const extraPoints = distributionPoints % rangeCount

    let currentStart = 0

    // Distribute values across ranges
    sortedRanges.forEach((range, index) => {
        range.min = currentStart

        // Calculate how many points this range should cover
        let rangeSize = 1 + pointsPerRange

        // Distribute any extra points to early ranges
        if (index < extraPoints) {
            rangeSize += 1
        }

        // For the last range, ensure it goes up to maxPossibleScore
        if (index === sortedRanges.length - 1) {
            range.max = maxPossibleScore
        } else {
            range.max = currentStart + rangeSize - 1
            // Next range starts after a gap of 1
            currentStart = range.max + 1
        }
    })

    // Force reactivity update
    selectedRanges.value = [...sortedRanges]
}

// Update addSelectedFactors to recalculate ranges when factors change
const addSelectedFactors = () => {
    const newFactors = availableFactors.value
        .filter((factor) => factor.selected)
        .filter((factor) => !selectedFactors.value.some((sf) => sf.id === factor.id))
        .map((factor) => ({
            ...factor,
            weight: 1, // Default weight
            scales: factor.scales.map((scale) => ({
                ...scale,
                selected: true
            }))
        }))

    selectedFactors.value = [...selectedFactors.value, ...newFactors] as SelectedFactor[]

    // Recalculate range values when factors change
    distributeRangeValues()
}

// Update addSelectedRanges to redistribute values when ranges change
const addSelectedRanges = () => {
    const newRanges = availableRanges.value
        .filter((range) => range.selected)
        .filter((range) => !selectedRanges.value.some((sr) => sr.id === range.id))
        .map((range, index) => ({
            ...range,
            minScore: 0,
            maxScore: 0,
            order: selectedRanges.value.length + index
        }))

    selectedRanges.value = [...selectedRanges.value, ...newRanges] as SelectedRange[]

    // Recalculate range values when ranges change
    distributeRangeValues()
}

// Handle weight change for factors
const handleWeightChange = (factorIndex: number, newWeight: number) => {
    if (isNaN(newWeight) || newWeight < 1) {
        newWeight = 1
    } else {
        // Round to nearest 0.5 increment
        newWeight = Math.max(1, Math.round(newWeight * 2) / 2)
    }
    selectedFactors.value[factorIndex].weight = newWeight
    // Recalculate range values when weight changes
    distributeRangeValues()
}

// Remove factor from selection
const removeFactor = (index: number) => {
    selectedFactors.value.splice(index, 1)
    // Recalculate range values when a factor is removed
    distributeRangeValues()
}

// Remove range from selection
const removeRange = (index: number) => {
    const rangeToRemove = sortedRanges.value[index]
    const actualIndex = selectedRanges.value.findIndex((r) => r.id === rangeToRemove.id)
    if (actualIndex !== -1) {
        selectedRanges.value.splice(actualIndex, 1)
        // Update order values for remaining ranges
        selectedRanges.value.forEach((range, idx) => {
            range.order = idx
        })
        // Recalculate range values when a range is removed
        distributeRangeValues()
    }
}

const fetchMatrix = async () => {
    if (!isEdit) return

    try {
        const response = await apiGet<RiskSetting>(`/risks/settings/${id}`, authStore)
        matrix.value = response
        matrix.value.review = response.review as ReviewPeriod

        // Initialize selected factors with scales
        if (response.riskFactorScales && response.riskFactorScales.length > 0) {
            // Group scales by factor
            const factorMap = new Map<number, RiskFactorScale[]>()
            response.riskFactorScales.forEach((scale) => {
                if (!factorMap.has(scale.riskFactorScale.factor?.id!)) {
                    factorMap.set(scale.riskFactorScale.factor?.id!, [])
                }
                factorMap.get(scale.riskFactorScale.factor?.id!)!.push(scale.riskFactorScale)
            })

            // Fetch full factor information for each factor

            const factors = await apiGet<RiskFactor[]>(`/risks/factors`, authStore)

            selectedFactors.value = factors
                .filter((factor) => factorMap.has(factor.id))
                .map((factor) => ({
                    id: factor.id,
                    title: factor.title,
                    weight:
                        response.riskFactorScales.find(
                            (fs) => fs.riskFactorScale.factor?.id === factor.id
                        )?.weight || 1, // Default weight for existing factors
                    scales: factor.scales.map((scale) => ({
                        ...scale,
                        selected: response.riskFactorScales.some(
                            (fs) =>
                                fs.riskFactorScale.factor?.id === factor.id &&
                                fs.riskFactorScale.scale === scale.scale
                        )
                    }))
                })) as SelectedFactor[]
        }

        // Initialize selected ranges with min/max scores
        if (response.riskRanges && response.riskRanges.length > 0) {
            selectedRanges.value = response.riskRanges.map((rangeSetting, index) => ({
                id: rangeSetting.range.id,
                title: rangeSetting.range.title,
                min: rangeSetting.min,
                max: rangeSetting.max,
                order: index
            })) as SelectedRange[]
        }

        loadingEntity.value = false
    } catch (error: any) {
        console.error('Error fetching matrix:', error)
        toast.showToast(t('common.error'), formatApiErrorMessage(error?.response?.data, t, 'errors.risk') || t('risks.add_matrix.toast_fetch_matrix'), 'error')
    }
}

const saveMatrix = async (values: any) => {
    if (isSaving.value) return

    isSaving.value = true

    if (selectedFactors.value.length < 2) {
        toast.showToast(t('common.error'), t('risks.add_matrix.toast_factors_min'), 'error')
        isSaving.value = false
        return
    }

    if (selectedRanges.value.length < 2) {
        toast.showToast(t('common.error'), t('risks.add_matrix.toast_ranges_min'), 'error')
        isSaving.value = false
        return
    }
    if (matrix.value.organizationUnits.length === 0) {
        toast.showToast(t('common.error'), t('risks.add_matrix.toast_org_min'), 'error')
        isSaving.value = false
        return
    }

    try {
        // Prepare selected factor scales
        const riskFactorScales: RiskFactorScale[] = []
        selectedFactors.value.forEach((factor) => {
            // Use type assertion to handle the selected property
            ;(factor.scales as SelectedScale[])
                .filter((scale) => scale.selected)
                .forEach((scale) => {
                    riskFactorScales.push({
                        id: scale.id,
                        scale: scale.scale,
                        scaleName: scale.scaleName,
                        factor: factor
                    })
                })
        })
        // Prepare range settings with required id property - using current range values directly
        const riskRanges: RiskRangeSetting[] = selectedRanges.value.map((range) => ({
            range: { id: range.id, title: range.title, color: range.color },
            min: range.min,
            max: range.max
        }))

        const payload = {
            title: values.name,
            description: values.description,
            riskFactorScales,
            riskRanges,
            operationThreshold: parseFloat(values.threshold) || 0,
            review: matrix.value.review,
            organizationUnits: matrix.value.organizationUnits.map((unit) => {
                return {
                    id: unit.id
                }
            }),
            includeChildren: matrix.value.includeChildren
        }

        if (isEdit) {
            await apiPut(`/risks/settings/${id}`, payload, authStore)
            toast.showToast(t('common.success'), t('risks.add_matrix.toast_updated'), 'success')
        } else {
            await apiPost('/risks/settings', payload, authStore)
            toast.showToast(t('common.success'), t('risks.add_matrix.toast_created'), 'success')
        }

        router.push(matrixSettingsHref.value)
    } catch (error: any) {
        console.error('Error saving matrix:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') || t('risks.add_matrix.toast_save_failed'),
            'error'
        )
    } finally {
        isSaving.value = false
    }
}

// Compute the maximum score for display
const maxScore = computed(() => {
    if (selectedFactors.value.length < 2) {
        return 0
    }
    const { maxPossibleScore } = calculateMaxScore()
    return maxPossibleScore
})

// Add computed property for sorted ranges
const sortedRanges = computed(() => {
    return [...selectedRanges.value].sort((a, b) => (a.order || 0) - (b.order || 0))
})

// Drag and drop handlers
const draggedIndex = ref<number | null>(null)

const handleDragStart = (index: number, event: DragEvent | MouseEvent) => {
    draggedIndex.value = index
    if (event instanceof DragEvent && event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/html', '')
    }
}

const handleDrop = (dropIndex: number, event: DragEvent) => {
    event.preventDefault()

    if (draggedIndex.value === null || draggedIndex.value === dropIndex) {
        return
    }

    const ranges = [...selectedRanges.value]
    const draggedRange = ranges[draggedIndex.value]

    // Remove the dragged item
    ranges.splice(draggedIndex.value, 1)

    // Insert at the new position
    ranges.splice(dropIndex, 0, draggedRange)

    // Update order values
    ranges.forEach((range, index) => {
        range.order = index
    })

    selectedRanges.value = ranges
    draggedIndex.value = null

    // Redistribute range values after reordering
    distributeRangeValues()
}

// Add a handler for when a range's max value is manually changed
const handleRangeMaxChange = (rangeIndex: number, newMaxValue: number) => {
    if (selectedRanges.value.length < 2) return
    if (isNaN(newMaxValue)) return
    const { maxPossibleScore } = calculateMaxScore()
    // Get a sorted copy of the ranges - to properly update adjacent ranges
    const sortedRanges = [...selectedRanges.value].sort((a, b) => (a.order || 0) - (b.order || 0))
    // Find the current range in the sorted array
    const currentRangeIndex = sortedRanges.findIndex((r) => r.id === sortedRanges[rangeIndex].id)
    if (currentRangeIndex === -1) return

    // Ensure the new max value is greater than the min value
    const currentRange = sortedRanges[currentRangeIndex]
    newMaxValue = Math.max(currentRange.min + 1, newMaxValue) // Add 1 to ensure no overlap

    // If this is the last range, make sure max doesn't exceed the maximum possible score

    if (newMaxValue > maxPossibleScore - (sortedRanges.length - 1 - currentRangeIndex) * 2) {
        newMaxValue = maxPossibleScore - (sortedRanges.length - 1 - currentRangeIndex) * 2
    }
    // Set the validated max value to the range
    currentRange.max = newMaxValue
    sortedRanges[currentRangeIndex].max = newMaxValue
    selectedRanges.value[rangeIndex].max = newMaxValue

    // Update following ranges, ensuring no overlaps
    for (let i = currentRangeIndex + 1; i < sortedRanges.length; i++) {
        // Set min to previous max + 1 to avoid overlap
        sortedRanges[i].min = sortedRanges[i - 1].max + 1

        // If this is the last range, ensure its max value reaches the max possible score
        if (i === sortedRanges.length - 1) {
            sortedRanges[i].max = maxPossibleScore
        } else {
            // For middle ranges, adjust proportionally, ensuring no overlap with next range
            const remainingRanges = sortedRanges.length - i
            const remainingScore = calculateMaxScore().maxPossibleScore - sortedRanges[i].min

            // Make sure each range has at least 1 number
            const minRangeSize = remainingRanges
            const availableForDistribution = Math.max(0, remainingScore - minRangeSize)

            sortedRanges[i].max =
                sortedRanges[i].min +
                Math.max(1, Math.floor(availableForDistribution / remainingRanges))
        }
    }

    // Check if ranges have exceeded max possible score and adjust if needed
    if (sortedRanges[sortedRanges.length - 1].max > maxPossibleScore) {
        // Adjust last range
        sortedRanges[sortedRanges.length - 1].max = maxPossibleScore
    }

    // Update preceding ranges if this is not the first range
    if (currentRangeIndex > 0) {
        // Update directly preceding range, ensuring no overlap
        sortedRanges[currentRangeIndex - 1].max = currentRange.min - 1

        // Update other preceding ranges if any
        for (let i = currentRangeIndex - 2; i >= 0; i--) {
            // Ensure spacing between ranges
            sortedRanges[i].max = sortedRanges[i + 1].min - 1

            // Ensure first range starts at 0 and has at least 1 number in range
            if (i === 0) {
                sortedRanges[i].min = 0

                // If min value is too close to max, adjust max to ensure at least 1 number in range
                if (sortedRanges[i].max < 1) {
                    // Need to shift all subsequent ranges
                    const minNeeded = 1
                    const adjustment = minNeeded - sortedRanges[i].max

                    // Adjust all subsequent ranges if there's not enough space
                    for (let j = i; j < sortedRanges.length - 1; j++) {
                        sortedRanges[j].max += adjustment
                        sortedRanges[j + 1].min = sortedRanges[j].max + 1
                    }
                }
            } else {
                // Set min to previous max + 1
                sortedRanges[i].min = sortedRanges[i - 1].max + 1

                // If min value is now greater than max, adjust max
                if (sortedRanges[i].min >= sortedRanges[i].max) {
                    sortedRanges[i].max = sortedRanges[i].min + 1

                    // May need to adjust subsequent ranges
                    for (let j = i + 1; j < currentRangeIndex; j++) {
                        sortedRanges[j].min = sortedRanges[j - 1].max + 1
                        if (sortedRanges[j].min >= sortedRanges[j].max) {
                            sortedRanges[j].max = sortedRanges[j].min + 1
                        }
                    }
                }
            }
        }
    }
    // Force reactivity update
    selectedRanges.value = [...sortedRanges]
}

// Add a handler for when a range's min value is manually changed
const handleRangeMinChange = (rangeIndex: number, newMinValue: number) => {
    if (selectedRanges.value.length < 2) return
    if (isNaN(newMinValue)) return

    // Get a sorted copy of the ranges
    const sortedRanges = [...selectedRanges.value].sort((a, b) => (a.order || 0) - (b.order || 0))

    // Find the current range in the sorted array
    const currentRangeIndex = sortedRanges.findIndex((r) => r.id === sortedRanges[rangeIndex].id)
    if (currentRangeIndex === -1) return

    // For the first range, min value must be 0
    if (currentRangeIndex === 0) {
        sortedRanges[0].min = 0
        selectedRanges.value[rangeIndex].min = 0
        return
    }

    // Ensure the new min value is less than the max value and greater than the previous max
    const currentRange = sortedRanges[currentRangeIndex]
    const prevMaxValue = sortedRanges[currentRangeIndex - 1].max

    // Min must be previous max + 1 to avoid overlap, and at least 1 less than current max
    newMinValue = Math.max(prevMaxValue + 1, Math.min(currentRange.max - 1, newMinValue))

    // Set the validated min value to the range
    currentRange.min = newMinValue
    selectedRanges.value[rangeIndex].min = newMinValue

    // Update the max value of the preceding range
    if (currentRangeIndex > 0) {
        // Previous range max should be min - 1 to avoid overlap
        const precedingRange = sortedRanges[currentRangeIndex - 1]
        precedingRange.max = newMinValue - 1

        // If this isn't the second range, adjust preceding ranges proportionally
        for (let i = currentRangeIndex - 2; i >= 0; i--) {
            sortedRanges[i].max = sortedRanges[i + 1].min - 1

            // Ensure the first range starts at 0
            if (i === 0) {
                sortedRanges[i].min = 0

                // If min and max are too close, adjust following ranges
                if (sortedRanges[i].max < 1) {
                    // Need to move all following ranges to make space
                    const minNeeded = 1
                    const adjustment = minNeeded - sortedRanges[i].max

                    // Adjust all subsequent ranges
                    for (let j = i; j < sortedRanges.length - 1; j++) {
                        sortedRanges[j].max += adjustment
                        sortedRanges[j + 1].min = sortedRanges[j].max + 1
                    }
                }
            } else {
                // Set min to previous max + 1
                sortedRanges[i].min = sortedRanges[i - 1].max + 1

                // If min is now greater than max, adjust max
                if (sortedRanges[i].min >= sortedRanges[i].max) {
                    sortedRanges[i].max = sortedRanges[i].min + 1

                    // This may require adjusting subsequent ranges
                    for (let j = i + 1; j < currentRangeIndex; j++) {
                        sortedRanges[j].min = sortedRanges[j - 1].max + 1
                        if (sortedRanges[j].min >= sortedRanges[j].max) {
                            sortedRanges[j].max = sortedRanges[j].min + 1
                        }
                    }
                }
            }
        }
    }

    // Force reactivity update
    selectedRanges.value = [...sortedRanges]
}

const fetchFactors = async () => {
    const factorResponse = await apiGet<RiskFactor[]>(`/risks/factors`, authStore)
    factors.value = factorResponse
}

const fetchRanges = async () => {
    const rangeResponse = await apiGet<RiskRange[]>(`/risks/ranges`, authStore)
    ranges.value = rangeResponse
}

const reloadFactors = async () => {
    const factorResponse = await apiGet<RiskFactor[]>(`/risks/factors`, authStore)
    factors.value = factorResponse
    availableFactors.value = factorResponse.map((factor) => ({
        ...factor,
        selected: selectedFactors.value.some((sf) => sf.id === factor.id)
    }))
    return availableFactors.value
}

const reloadRanges = async () => {
    const rangeResponse = await apiGet<RiskRange[]>(`/risks/ranges`, authStore)
    ranges.value = rangeResponse
    availableRanges.value = rangeResponse.map((range) => ({
        ...range,
        selected: selectedRanges.value.some((sr) => sr.id === range.id),
        minScore: 0,
        maxScore: 0
    }))
    return availableRanges.value
}

onMounted(() => {
    if (isEdit) {
        fetchMatrix()
    }
    fetchFactors()
    fetchRanges()
})
</script>
