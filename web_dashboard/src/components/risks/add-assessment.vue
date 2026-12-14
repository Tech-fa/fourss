<template>
    <BreadCrums
    test-id="ra-add-title"
        :crumbs="breadcrumbs"
    />
    <div id="content" class="pt-10 px-6">
        <div id="assessment-form" class="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-6 mb-8">
            <Form @submit="saveAssessment" ref="formRef" v-if="!loadingEntity">
                <div class="space-y-6">
                    <div v-if="!isEdit" class="space-y-3">
                        <Notice
                            v-if="!loadingActivities && !activities.length"
                            :description="t('risks.assessment_form.missing_activities_notice')"
                            level="warning"
                        />
                        <Notice
                            v-if="!loadingRiskSettings && !riskSettings.length"
                            :description="t('risks.assessment_form.missing_matrices_notice')"
                            level="warning"
                        />
                    </div>
                    
                    <AppInputForm
                        test-id="assessment-name-input"
                        name="name"
                        :label="t('risks.assessment_form.label_name')"
                        type="textarea"
                        :placeholder="t('risks.assessment_form.placeholder_name')"
                        :rules="(v: any) => (!v ? t('risks.assessment_form.rule_name_required') : true)"
                        v-if="!isEdit || assessment?.name"
                        :value="assessment?.name"
                        required
                    />

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        <div class="space-y-2">
                            <div class="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <label class="block text-sm">
                                    {{ t('risks.assessment_form.label_activity') }}
                                    <span class="text-red-700">*</span>
                                </label>
                                <AddAndReload
                                    :href="activitiesHref"
                                    :addText="t('risks.settings.add_activity')"
                                    add-test-id="assessment-add-activity-button"
                                    reload-test-id="assessment-reload-activities-button"
                                    @reload="fetchActivities"
                                />
                            </div>
                            <Select2
                                test-id="activity-select"
                                v-model="selectedActivity"
                                :values="activities"
                                :placeholder="t('risks.assessment_form.placeholder_activity')"
                                :display="(value: any) => value?.name || ''"
                                :rules="(v: any) => (!v ? t('risks.assessment_form.rule_activity_required') : true)"
                                required
                            />
                        </div>

                        <div
                            v-if="!isEdit || assessment?.assessmentDate"
                            class="mt-2 [&>div]:!space-y-4"
                        >
                            <AppInputForm
                                test-id="assessment-date-input"
                                name="assessmentDate"
                                :label="t('risks.assessment_form.label_assessment_date')"
                                type="date"
                                :placeholder="t('risks.assessment_form.placeholder_assessment_date')"
                                :rules="(v: any) => (!v ? t('risks.assessment_form.rule_assessment_date_required') : true)"
                                :value="
                                    assessment?.assessmentDate
                                        ? formatDateToInput(assessment?.assessmentDate)
                                        : undefined
                                "
                                required
                            />
                        </div>

                        <div class="space-y-2">
                            <div class="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <label class="block text-sm">
                                    {{ t('risks.assessment_form.label_assessment_matrix') }}
                                    <span class="text-red-700">*</span>
                                </label>
                                <AddAndReload
                                    :href="matrixHref"
                                    :addText="t('risks.settings.add_matrix')"
                                    add-test-id="assessment-add-matrix-button"
                                    reload-test-id="assessment-reload-matrices-button"
                                    @reload="fetchRiskSettings"
                                />
                            </div>
                            <Select2
                                test-id="assessment-matrix-select"
                                v-model="selectedRiskSetting"
                                :values="riskSettings"
                                :placeholder="t('risks.assessment_form.placeholder_risk_setting')"
                                :display="(value: RiskSetting) => value?.title"
                                :rules="(v: any) => (!v ? t('risks.assessment_form.rule_risk_setting_required') : true)"
                                required
                            />
                        </div>
                        <div class="space-y-2 md:col-span-2">
                            <div class="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <label class="block text-sm">
                                    {{ t('risks.assessment_form.label_risk_type') }}
                                </label>
                                <AddAndReload
                                    :href="riskTypesHref"
                                    :addText="t('risks.risk_types.add_button')"
                                    add-test-id="assessment-add-risk-type-button"
                                    reload-test-id="assessment-reload-risk-types-button"
                                    @reload="fetchRiskTypes"
                                />
                            </div>
                            <Select2
                                test-id="risk-type-select"
                                v-model="selectedRiskType"
                                :values="riskTypes"
                                :placeholder="t('risks.assessment_form.placeholder_risk_type')"
                                :display="(value: RiskType) => value?.name || ''"
                                optional
                            />
                        </div>
                        <div
                            v-if="canReadProcesses && !lockedProcessId"
                            class="space-y-2 md:col-span-2"
                            test-id="assessment-process-field"
                        >
                            <label class="block text-sm">
                                {{ t('risks.assessment_form.label_process') }}
                                <span class="text-red-700">*</span>
                            </label>
                            <Select2
                                test-id="assessment-process-select"
                                v-model="selectedProcess"
                                :values="processOptions"
                                :placeholder="t('risks.assessment_form.placeholder_process')"
                                :display="displayProcess"
                                :rules="(v: any) => (!v ? t('risks.assessment_form.rule_process_required') : true)"
                                required
                            />
                            <p class="text-xs text-neutral-500">
                                {{ t('risks.assessment_form.process_hint') }}
                            </p>
                        </div>
                        <!-- <div v-if="sitesModuleEnabled" class="space-y-2 md:col-span-2">
                            <label class="block text-sm">
                                {{ t('risks.assessment_form.label_site') }}
                            </label>
                            <Select2
                                v-if="selectedOrganizationUnit"
                                test-id="site-select"
                                v-model="selectedSite"
                                :values="sites"
                                :placeholder="t('risks.assessment_form.placeholder_site')"
                                :display="displaySite"
                                optional
                            />
                            <div
                                v-else
                                class="flex min-h-[42px] items-center text-sm text-gray-500"
                                test-id="site-select-hint"
                            >
                                {{ t('risks.assessment_form.hint_select_org_first') }}
                            </div>
                        </div> -->
                    </div>

                    <p class="text-xs text-neutral-500">
                        {{ t('risks.assessment_form.links_managed_on_view') }}
                    </p>

                    <div class="flex justify-end space-x-4 pt-6 border-t border-neutral-200">
                        <AppButton
                            test-id="cancel-assessment-button"
                            buttonStyle="secondary"
                            :href="cancelHref"
                            type="button"
                        >
                            {{ t('common.cancel') }}
                        </AppButton>
                        <AppButton test-id="create-assessment-button" buttonStyle="primary" type="submit" :loading="isSaving">
                            {{ isEdit ? t('risks.assessment_form.update') : t('risks.assessment_form.create') }}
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
// @ts-nocheck
import { ref, onMounted, watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import AppInputForm from '../AppInputForm.vue'
import { apiGet, apiPost, apiPut } from '../../util/api'
import { useAuthStore } from '../../stores/auth'
import { Form } from 'vee-validate'
import { useToast } from '@/stores/notification'
import Spinner from '../Spinner.vue'
import Select2 from '../Select2.vue'
import AddAndReload from '../AddAndReload.vue'
import Notice from '../Notice.vue'
import type { RiskAssessment, RiskSetting, RiskType } from '../../util/interfaces'
import { formatDateToInput, formatApiErrorMessage } from '@/util/util'
import { getSiteOptions, type SiteSummary, SITES_ERROR_I18N_PREFIX } from '@/components/sites/endpoints'
import { getProcess, getProcessOptions, type ProcessSummary } from '@/components/processes/endpoints'
import { PROCESS_ROOT, resolveProcessId } from '@/components/processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'
import { firstInheritedTeamId } from './inherited-teams'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const { t, locale } = useI18n()
const formRef = ref()

const sitesModuleEnabled = computed(() =>
    authStore.hasPermissions({ subject: 'sites', actions: ['read'] })
)

const canReadProcesses = computed(() =>
    authStore.hasPermissions({ subject: 'processes', actions: ['read'] })
)

const displayProcess = (process?: ProcessSummary | null) => {
    if (!process) return ''
    return process.code ? `${process.name} (${process.code})` : process.name
}

const id = route.params.id as string
const isEdit = !!id
const loadingEntity = ref(!!id)
const isSaving = ref(false)
const fromDetail = route.query.from === 'detail'
const lockedProcessId = computed(() => resolveProcessId(route))
const activitiesHref = computed(() =>
    lockedProcessId.value ? riskPaths.activities(lockedProcessId.value) : PROCESS_ROOT
)
const matrixHref = computed(() =>
    lockedProcessId.value ? riskPaths.matrix(lockedProcessId.value) : PROCESS_ROOT
)
const riskTypesHref = computed(() =>
    lockedProcessId.value ? riskPaths.settings(lockedProcessId.value, 3) : PROCESS_ROOT
)
const cancelHref = computed(() => {
    if (!lockedProcessId.value) return PROCESS_ROOT
    if (fromDetail && isEdit) return riskPaths.assessmentView(lockedProcessId.value, id)
    return riskPaths.list(lockedProcessId.value)
})

const breadcrumbs = computed(() => {
    void locale.value
    if (isEdit && fromDetail) {
        return riskCrumbs(t, lockedProcessId.value, [
            {
                name: t('risks.assessment_form.breadcrumb_risk_assessment'),
                path: lockedProcessId.value
                    ? riskPaths.assessmentView(lockedProcessId.value, id)
                    : PROCESS_ROOT,
                icon: 'fa-solid fa-clipboard-list'
            },
            {
                name: t('risks.assessment_form.breadcrumb_edit'),
                path: lockedProcessId.value
                    ? riskPaths.assessmentEdit(lockedProcessId.value, id)
                    : PROCESS_ROOT,
                icon: 'fa-solid fa-pen-to-square'
            }
        ])
    }
    return riskCrumbs(t, lockedProcessId.value, [
        {
            name: isEdit ? t('risks.assessment_form.breadcrumb_edit') : t('risks.assessment_form.breadcrumb_add'),
            path: lockedProcessId.value
                ? isEdit
                    ? riskPaths.assessmentEdit(lockedProcessId.value, id)
                    : riskPaths.assessmentsAdd(lockedProcessId.value)
                : PROCESS_ROOT,
            icon: 'fa-solid fa-plus'
        }
    ])
})

const activities = ref<any[]>([])
const loadingActivities = ref(false)
const loadingRiskSettings = ref(false)
const selectedActivity = ref<any>(null)
const riskSettings = ref<RiskSetting[]>([])
const selectedRiskSetting = ref<any>(null)
const riskTypes = ref<RiskType[]>([])
const selectedRiskType = ref<RiskType | null>(null)
const sites = ref<SiteSummary[]>([])
const selectedSite = ref<SiteSummary | null>(null)
const processOptions = ref<ProcessSummary[]>([])
const selectedProcess = ref<ProcessSummary | null>(null)

const assessment = ref<RiskAssessment>()
const suppressActivityReset = ref(false)
const suppressMatrixReset = ref(false)
const suppressSiteReset = ref(false)

const loadSitesForProcess = async (processId: string | null | undefined) => {
    if (!sitesModuleEnabled.value || !processId) {
        sites.value = []
        return
    }
    try {
        const process = await getProcess(processId, authStore)
        const orgUnitId = firstInheritedTeamId({ process })
        if (orgUnitId == null) {
            sites.value = []
            return
        }
        sites.value = (await getSiteOptions(authStore, {
            organizationUnitId: orgUnitId,
        })) || []
    } catch (error) {
        console.error('Error fetching sites:', error)
        sites.value = []
    }
}

const fetchRiskTypes = async () => {
    try {
        const response = await apiGet<RiskType[]>('/risks/types', authStore)
        riskTypes.value = response
    } catch (error) {
        console.error('Error fetching risk types:', error)
        toast.showToast(t('common.error'), t('risks.assessment_form.toast_fetch_risk_types_failed'), 'error')
    }
}

const fetchRiskSettings = async () => {
    loadingRiskSettings.value = true
    try {
        const response = await apiGet<any[]>('/risks/settings', authStore)
        riskSettings.value = response
    } catch (error) {
        console.error('Error fetching risk settings:', error)
        toast.showToast(t('common.error'), t('risks.assessment_form.toast_fetch_settings_failed'), 'error')
    } finally {
        loadingRiskSettings.value = false
    }
}

watch(
    () => lockedProcessId.value || selectedProcess.value?.id,
    async (processId) => {
        if (!suppressSiteReset.value) {
            selectedSite.value = null
        }
        await loadSitesForProcess(processId)
    }
)

const fetchActivities = async () => {
    loadingActivities.value = true
    try {
        const response = await apiGet<any[]>('/risks/activities', authStore)
        activities.value = response
    } catch (error) {
        console.error('Error fetching activities:', error)
        toast.showToast(t('common.error'), t('risks.assessment_form.toast_fetch_activities_failed'), 'error')
    } finally {
        loadingActivities.value = false
    }
}

const loadProcessOptions = async () => {
    if (!canReadProcesses.value) {
        processOptions.value = []
        return
    }
    try {
        processOptions.value = await getProcessOptions(authStore)
    } catch (error) {
        console.error('Error fetching processes:', error)
        processOptions.value = []
    }
}

const fetchAssessment = async () => {
    if (!isEdit) return

    try {
        const response = await apiGet<typeof assessment.value>(
            `/risks/assessments/${id}`,
            authStore
        )
        if (response) {
            assessment.value = response
            suppressActivityReset.value = true
            suppressMatrixReset.value = true
            suppressSiteReset.value = true
            selectedActivity.value = response.activity
            selectedRiskSetting.value = response.riskSetting
            selectedRiskType.value = response.riskType ?? null
            selectedProcess.value = response.process
                ? processOptions.value.find((process) => process.id === response.process?.id) || {
                      id: response.process.id,
                      name: response.process.name,
                      code: response.process.code ?? null
                  }
                : null
            await Promise.all([
                fetchActivities(),
                fetchRiskSettings(),
                loadSitesForProcess(response.process?.id || lockedProcessId.value)
            ])
            selectedSite.value =
                (response.siteId &&
                    sites.value.find((site) => site.id === response.siteId)) ||
                (response.site
                    ? {
                          id: response.site.id,
                          name: response.site.name,
                          code: response.site.code,
                          status: response.site.status as any
                      }
                    : null)
            suppressActivityReset.value = false
            suppressMatrixReset.value = false
            suppressSiteReset.value = false
        }
        loadingEntity.value = false
    } catch (error) {
        console.error('Error fetching assessment:', error)
        toast.showToast(t('common.error'), t('risks.assessment_form.toast_fetch_assessment_failed'), 'error')
    }
}

const saveAssessment = async (values: any) => {
    if (isSaving.value) return
    const processId = lockedProcessId.value || selectedProcess.value?.id
    if (!selectedActivity.value || !selectedRiskSetting.value || !processId) {
        toast.showToast(t('common.error'), t('risks.assessment_form.toast_selection_required'), 'error')
        return
    }

    isSaving.value = true
    try {
        const payload: Record<string, unknown> = {
            activity: { id: selectedActivity.value?.id },
            assessmentDate: new Date(values.assessmentDate).getTime(),
            riskSetting: { id: selectedRiskSetting.value?.id },
            name: values.name,
            riskType: selectedRiskType.value?.id ? { id: selectedRiskType.value.id } : null,
            processId
        }
        if (sitesModuleEnabled.value) {
            payload.siteId = selectedSite.value?.id ?? null
        }

        if (isEdit) {
            await apiPut(`/risks/assessments/${id}`, payload, authStore)
            toast.showToast(t('common.success'), t('risks.assessment_form.toast_updated'), 'success')
            if (fromDetail) {
                router.push(
                    lockedProcessId.value
                        ? riskPaths.assessmentView(lockedProcessId.value, id)
                        : PROCESS_ROOT
                )
            } else {
                router.push(
                    lockedProcessId.value ? riskPaths.list(lockedProcessId.value) : PROCESS_ROOT
                )
            }
        } else {
            const res = await apiPost<RiskAssessment>('/risks/assessments', payload, authStore)
            toast.showToast(t('common.success'), t('risks.assessment_form.toast_created'), 'success')
            const redirect = route.query.redirect as string | undefined
            router.push(
                redirect ||
                    (lockedProcessId.value && res.id
                        ? riskPaths.assessmentView(lockedProcessId.value, res.id)
                        : PROCESS_ROOT)
            )
        }
    } catch (error: any) {
        console.error('Error saving assessment:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error.response?.data, t, 'errors.risk') ||
                formatApiErrorMessage(error.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                t('risks.assessment_form.toast_save_failed'),
            'error'
        )
    } finally {
        isSaving.value = false
    }
}

onMounted(async () => {
    await Promise.all([
        fetchRiskTypes(),
        loadProcessOptions(),
        fetchActivities(),
        fetchRiskSettings()
    ])

    if (isEdit) {
        await fetchAssessment()
    } else {
        const queryProcessId = lockedProcessId.value
        if (queryProcessId) {
            selectedProcess.value =
                processOptions.value.find((process) => process.id === queryProcessId) || null
            await loadSitesForProcess(queryProcessId)
        }
    }
})
</script>
