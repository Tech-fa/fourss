<template>
    <div id="root" class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main id="main-content" class="p-4 sm:p-6 lg:p-8">
            <div
                id="hazard-form"
                class="max-w-3xl mx-auto bg-white rounded-lg shadow-sm text-start"
                :dir="isRtl ? 'rtl' : 'ltr'"
                test-id="hazard-form"
            >
                <div class="p-6 border-b">
                    <h2 class="text-lg">
                        {{
                            isEditMode
                                ? t('hazards.form.page_title_edit')
                                : t('hazards.form.page_title_add')
                        }}
                    </h2>
                    <p class="text-neutral-500">
                        {{
                            isEditMode
                                ? t('hazards.form.page_subtitle_edit')
                                : t('hazards.form.page_subtitle_add')
                        }}
                    </p>
                </div>

                <Form
                    @submit="handleSubmit"
                    :initial-values="formData"
                    class="p-6 space-y-6"
                    v-if="!loading"
                >
                    <Notice
                        v-if="!hazardTypes.length"
                        :description="t('hazards.form.missing_hazard_types_notice')"
                        level="warning"
                    />

                    <AppInputForm
                        name="name"
                        :label="t('common.Name')"
                        type="text"
                        :placeholder="t('hazards.form.name_placeholder')"
                        :rules="(v: any) => (!v ? t('hazards.form.name_required') : true)"
                        :required="true"
                        test-id="hazard-name-input"
                    />

                    <AppTextareaForm
                        name="description"
                        :label="t('common.Description')"
                        :placeholder="t('hazards.form.description_placeholder')"
                        test-id="hazard-description-textarea"
                    />

                    <div class="space-y-2">
                        <div class="flex justify-between items-center gap-2">
                            <label class="block text-sm font-medium text-neutral-700">
                                {{ t('hazards.form.hazard_type_label') }}
                                <span class="text-red-700">*</span>
                            </label>
                            <AddAndReload
                                href="/plan/hazards/settings"
                                :addText="t('hazards.hazard_types.add_button')"
                                :reloadText="t('common.reload')"
                                @reload="fetchHazardTypes"
                            />
                        </div>
                        <Select2
                            v-model="selectedHazardType"
                            :values="hazardTypes"
                            :display="hazardTypeLabel"
                            :placeholder="t('hazards.form.hazard_type_placeholder')"
                            test-id="hazard-type-select"
                        />
                        <p v-if="showValidation && !selectedHazardType?.id" class="text-red-600 text-xs">
                            {{ t('hazards.form.hazard_type_required') }}
                        </p>
                    </div>

                    <div class="space-y-2" v-if="showTeamSelect">
                        <label class="block text-sm font-medium text-neutral-700">
                            {{ t('hazards.form.org_units_label') }}
                            <span class="text-red-700">*</span>
                        </label>
                        <SearcheableMultiSelect
                            v-model="selectedTeams"
                            :results="teams"
                            :display="(team?: OrganizationUnit) => team?.name || ''"
                            :placeholder="t('hazards.form.org_units_placeholder')"
                            test-id="hazard-teams-multiselect"
                        />
                        <p v-if="showValidation && !selectedTeams.length" class="text-red-600 text-xs">
                            {{ t('hazards.form.org_units_required') }}
                        </p>
                    </div>

                    <div
                        class="space-y-4 rounded-md border border-neutral-200 p-4"
                        test-id="hazard-link-section"
                    >
                        <div>
                            <h3 class="text-sm font-medium text-neutral-700">
                                {{ t('hazards.form.linked_entities_title') }}
                            </h3>
                            <p class="text-xs text-neutral-500 mt-1">
                                {{ t('hazards.form.link_hint') }}
                            </p>
                        </div>

                        <div class="space-y-2">
                            <div class="flex justify-between items-center gap-2">
                                <label class="block text-sm text-neutral-700">
                                    {{ t('hazards.form.linked_risk_assessments') }}
                                </label>
                                <AddAndReload
                                    href="/context-of-organization/processes"
                                    :addText="t('hazards.form.add_risk_assessment')"
                                    :reloadText="t('common.reload')"
                                    add-test-id="hazard-add-risk-assessment-button"
                                    reload-test-id="hazard-reload-risk-assessments-button"
                                    @reload="fetchRiskAssessments"
                                />
                            </div>
                            <MultiSelect
                                v-model="selectedRiskAssessments"
                                :results="riskAssessments"
                                :display="(val?: RiskAssessmentOption) => val?.name || ''"
                                :placeholder="t('hazards.form.risk_assessment_placeholder')"
                                test-id="hazard-risk-assessment-select"
                            />
                        </div>
                    </div>

                    <div
                        class="p-6 border-t bg-neutral-50 flex items-center justify-end gap-4 rtl:flex-row-reverse rtl:justify-start"
                    >
                        <AppButton
                            buttonStyle="secondary"
                            type="button"
                            @click="cancel"
                            test-id="hazard-cancel-button"
                        >
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton
                            buttonStyle="primary"
                            type="submit"
                            :loading="isSubmitting"
                            test-id="hazard-save-button"
                        >
                            {{
                                isEditMode
                                    ? t('hazards.form.page_submit_edit')
                                    : t('hazards.form.page_submit_add')
                            }}
                        </AppButton>
                    </div>
                </Form>
                <div v-else>
                    <div class="flex items-center justify-center h-60">
                        <Spinner width="5" />
                    </div>
                </div>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Form } from 'vee-validate'
import { useRoute, useRouter } from 'vue-router'
import AppInputForm from '@/components/AppInputForm.vue'
import AppTextareaForm from '@/components/AppTextareaForm.vue'
import AppButton from '../AppButton.vue'
import Select2 from '../Select2.vue'
import MultiSelect from '../MultiSelect.vue'
import SearcheableMultiSelect from '../SearcheableMultiSelect.vue'
import Notice from '../Notice.vue'
import BreadCrums from '../breadCrums.vue'
import Spinner from '../Spinner.vue'
import AddAndReload from '../AddAndReload.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { apiGet } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import type { OrganizationUnit, RiskAssessment } from '@/util/interfaces'
import { getOrgUnits } from '@/components/common/endpoints'
import { showTeamPicker, resolveSelectedTeams } from '@/util/teams-feature'
import {
    createHazard,
    getHazard,
    getHazardTypeTree,
    HAZARDS_ERROR_I18N_PREFIX,
    updateHazard,
    type HazardType
} from './endpoints'
import { flattenHazardTypesForSelect, displayHazardTypeName } from './hazard-type-utils'

type RiskAssessmentOption = { id: string | number; name: string }

const { t, locale } = useI18n()
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()

const hazardId = route.params.id as string | undefined
const isEditMode = !!hazardId
const isRtl = computed(() => locale.value === 'ar')

const showValidation = ref(false)
const loading = ref(true)
const isSubmitting = ref(false)
const hazardTypes = ref<Array<HazardType & { label?: string }>>([])
const teams = ref<OrganizationUnit[]>([])
const selectedHazardType = ref<HazardType | null>(null)
const selectedTeams = ref<OrganizationUnit[]>([])
const riskAssessments = ref<RiskAssessmentOption[]>([])
const selectedRiskAssessments = ref<RiskAssessmentOption[]>([])

const showTeamSelect = computed(() => showTeamPicker(teams.value.length))

const formData = ref<{ name: string | undefined; description: string }>({
    name: undefined,
    description: ''
})

const crumbs = computed(() => [
    {
        name: t('nav.hazards'),
        path: '/plan/hazards',
        icon: 'fa-solid fa-triangle-exclamation'
    },
    {
        name: isEditMode ? t('hazards.form.breadcrumb_edit') : t('hazards.form.breadcrumb_add'),
        path: '',
        icon: ''
    }
])

const handleSubmit = async (values: any) => {
    showValidation.value = true
    if (!selectedHazardType.value?.id) return
    if (!selectedTeams.value.length) return

    isSubmitting.value = true
    try {
        const payload = {
            name: values.name,
            description: values.description,
            hazardTypeId: selectedHazardType.value.id,
            teamId: Number(selectedTeams.value[0]?.id),
            riskAssessmentIds: selectedRiskAssessments.value.map((ra) => String(ra.id))
        }

        if (isEditMode && hazardId) {
            await updateHazard(hazardId, { id: hazardId, ...payload }, authStore)
        } else {
            await createHazard(payload, authStore)
        }

        toast.showToast(t('common.success'), t('hazards.main.toast_saved'), 'success')
        router.push('/plan/hazards')
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                t('hazards.main.toast_save_failed'),
            'error'
        )
    } finally {
        isSubmitting.value = false
    }
}

const cancel = () => {
    router.push('/plan/hazards')
}

const hazardTypeLabel = (val?: HazardType & { label?: string }) =>
    val?.label || (val ? displayHazardTypeName(val, t) : '')

const fetchHazardTypes = async () => {
    const response = await getHazardTypeTree(authStore)
    const flat = flattenHazardTypesForSelect(response?.data || [])
    hazardTypes.value = flat.map((opt) => ({
        id: opt.id,
        name: opt.label,
        label: opt.label,
        isSystem: opt.isSystem,
        parentId: opt.parentId ?? null
    }))
}

const fetchRiskAssessments = async () => {
    const assessmentsResponse = await apiGet<{ data: RiskAssessment[] }>(
        '/risks/assessments?perPage=100&page=1',
        authStore
    )
    riskAssessments.value = (assessmentsResponse?.data || []).map((assessment) => ({
        id: assessment.id,
        name: assessment.name
    }))
}

onMounted(async () => {
    try {
        const [, teamsResponse] = await Promise.all([
            fetchHazardTypes(),
            getOrgUnits('hazards', authStore),
            fetchRiskAssessments()
        ])
        teams.value = teamsResponse || []
        selectedTeams.value = resolveSelectedTeams(teams.value)

        if (isEditMode && hazardId) {
            const hazard = await getHazard(hazardId, authStore)
            formData.value = {
                name: hazard.name,
                description: hazard.description || ''
            }
            selectedHazardType.value =
                hazardTypes.value.find((type) => type.id === hazard.hazardType?.id) || null

            const teamMatch = teams.value.filter((team) => Number(team.id) === Number(hazard.teamId))
            selectedTeams.value = resolveSelectedTeams(teams.value, teamMatch)

            const linkedIds = new Set(
                (hazard.riskAssessments || []).map((ra) => String(ra.id))
            )
            selectedRiskAssessments.value = riskAssessments.value.filter((ra) =>
                linkedIds.has(String(ra.id))
            )
            for (const ra of hazard.riskAssessments || []) {
                if (
                    !selectedRiskAssessments.value.some(
                        (selected) => String(selected.id) === String(ra.id)
                    )
                ) {
                    selectedRiskAssessments.value.push({ id: ra.id, name: ra.name })
                }
            }
        }
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                t('hazards.form.toast_load_failed'),
            'error'
        )
        router.push('/plan/hazards')
    } finally {
        loading.value = false
    }
})
</script>
