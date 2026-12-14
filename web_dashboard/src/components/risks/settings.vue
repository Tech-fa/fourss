<template>
    <BreadCrums :crumbs="crumbs" />
    <div id="content" class="pt-10 px-6">
        <Tabs
            :tabs="settingTabs"
            v-model="activeTab"
            :test-ids="[
                'risk-settings-tab-button',
                'matrix-settings-tab-button',
                'activities-tab-button',
                'risk-types-tab-button'
            ]"
        />

        <div
            id="factors-section"
            class="grid grid-cols-1 lg:grid-cols-2 gap-6"
            v-if="activeTab === 0"
        >
            <div
                id="factors-list"
                class="bg-white rounded-lg border border-neutral-200 p-6"
                test-id="factors-list"
            >
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-lg">{{ t('risks.settings.factors_title') }}</h2>
                    <Can :subjects="['risk_factors']" :actions="['create']">
                        <AppButton
                            buttonStyle="primary"
                            class="flex items-center gap-2"
                            :href="addFactorHref"
                            test-id="add-button"
                        >
                            <i class="fa-solid fa-plus"></i>
                            <span>{{ t('risks.settings.add_factor') }}</span>
                        </AppButton>
                    </Can>
                </div>

                <div class="space-y-4">
                    <div
                        v-for="factor in riskFactors"
                        :key="factor.id"
                        class="border border-neutral-200 rounded-lg p-4"
                        test-id="factor-item"
                    >
                        <div class="flex justify-between items-start mb-3">
                            <div>
                                <h3>{{ factor.title }}</h3>
                            </div>
                            <div class="flex gap-2">
                                <Can :subjects="['risk_factors']" :actions="['update']">
                                    <AppButton
                                        buttonStyle="secondary"
                                        class="p-2"
                                        :href="riskPaths.factorEdit(processId, factor.id)"
                                        test-id="edit-button"
                                    >
                                        <i class="fa-solid fa-pen text-neutral-600"></i>
                                    </AppButton>
                                </Can>
                                <Can :subjects="['risk_factors']" :actions="['delete']">
                                    <AppButton
                                        buttonStyle="secondary"
                                        class="p-2"
                                        @click="deleteFactor(factor.id)"
                                        :warn-before="t('risks.settings.delete_factor_warn')"
                                        test-id="delete-button"
                                    >
                                        <i class="fa-solid fa-trash text-neutral-600"></i>
                                    </AppButton>
                                </Can>
                            </div>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <span
                                v-for="(scale, index) in factor.scales"
                                :key="index"
                                class="px-3 py-1 bg-neutral-100 rounded-full text-sm"
                            >
                                {{ scale.scaleName }} ({{ scale.scale }})
                            </span>
                        </div>
                    </div>
                    <div v-if="loadingFactor" class="flex justify-center items-center h-full">
                        <Spinner width="5" />
                    </div>
                </div>
            </div>

            <div
                id="ranges-list"
                class="bg-white rounded-lg border border-neutral-200 p-6"
                test-id="risk-ranges-section"
            >
                <div class="flex justify-between items-center mb-6">
                    <h2 class="text-lg">{{ t('risks.settings.ranges_title') }}</h2>
                    <Can :subjects="['risk_ranges']" :actions="['create']">
                        <AppButton
                            buttonStyle="primary"
                            class="flex items-center gap-2"
                            @click="openAddRangeModal"
                            test-id="add-range-button"
                        >
                            <i class="fa-solid fa-plus"></i>
                            <span>{{ t('risks.settings.add_range') }}</span>
                        </AppButton>
                    </Can>
                </div>

                <div class="space-y-4">
                    <div
                        v-for="range in riskRanges"
                        :key="range.id"
                        class="border border-neutral-200 rounded-lg p-4"
                        test-id="range-card"
                    >
                        <div class="flex justify-between items-start mb-3">
                            <div>
                                <h3 test-id="range-title">{{ range.title }}</h3>
                                <div class="flex items-center gap-2">
                                    <div
                                        class="w-4 h-4 rounded-full"
                                        :style="{ backgroundColor: range.color }"
                                        test-id="range-color-swatch"
                                    ></div>
                                    <span test-id="range-color-hex">{{ range.color }}</span>
                                </div>
                            </div>
                            <div class="flex gap-2">
                                <Can :subjects="['risk_ranges']" :actions="['update']">
                                    <AppButton
                                        buttonStyle="secondary"
                                        class="p-2"
                                        @click="openAddRangeModal(range)"
                                        test-id="range-edit"
                                    >
                                        <i class="fa-solid fa-pen text-neutral-600"></i>
                                    </AppButton>
                                </Can>
                                <Can :subjects="['risk_ranges']" :actions="['delete']">
                                    <AppButton
                                        buttonStyle="secondary"
                                        class="p-2"
                                        @click="deleteRange(range.id)"
                                        :warn-before="t('risks.settings.delete_range_warn')"
                                        test-id="range-delete"
                                    >
                                        <i class="fa-solid fa-trash text-neutral-600"></i>
                                    </AppButton>
                                </Can>
                            </div>
                        </div>
                    </div>
                    <div v-if="loadingRange" class="flex justify-center items-center h-full">
                        <Spinner width="5" />
                    </div>
                </div>
            </div>
        </div>
        <div id="matrix-section" v-if="activeTab === 1">
            <div class="p-2 w-full flex justify-start">
                <Can :subjects="['risk_settings']" :actions="['create']">
                    <AppButton
                        buttonStyle="primary"
                        class="flex items-center gap-2"
                        :href="addMatrixHref"
                        test-id="add-matrix-button"
                    >
                        <i class="fa-solid fa-plus"></i>
                        <span>{{ t('risks.settings.add_matrix') }}</span>
                    </AppButton>
                </Can>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6" test-id="matrix-list">
                <div
                    class="bg-white rounded-lg border border-neutral-200 p-6"
                    v-for="setting in riskSettings"
                    :key="setting.id"
                    :test-id="`matrix-row-id-${setting.id}`"
                >
                    <div class="flex justify-between items-start mb-4">
                        <h3>{{ setting.title }}</h3>
                        <div class="flex gap-2">
                            <Can :subjects="['risk_settings']" :actions="['update']">
                                <AppButton
                                    buttonStyle="secondary"
                                    class="p-2"
                                    :href="riskPaths.matrixEdit(processId, setting.id)"
                                    test-id="matrix-edit"
                                >
                                    <i class="fa-solid fa-pen text-neutral-600"></i>
                                </AppButton>
                            </Can>
                            <Can :subjects="['risk_settings']" :actions="['delete']">
                                <AppButton
                                    buttonStyle="secondary"
                                    class="p-2"
                                    @click="deleteMatrix(setting.id)"
                                    :warn-before="t('risks.settings.delete_matrix_warn')"
                                    test-id="matrix-delete"
                                >
                                    <i class="fa-solid fa-trash text-neutral-600"></i>
                                </AppButton>
                            </Can>
                        </div>
                    </div>
                    <div class="space-y-3 mb-4">
                        <div class="flex items-center gap-2 text-sm text-neutral-600">
                            <i class="fa-solid fa-layer-group w-5 shrink-0"></i>
                            <span>{{
                                t('risks.settings.matrix_scales_count', {
                                    count: setting.riskFactorScales.length
                                })
                            }}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm text-neutral-600">
                            <i class="fa-solid fa-shield-halved w-5 shrink-0"></i>
                            <span>{{
                                t('risks.settings.matrix_ranges_count', {
                                    count: setting.riskRanges.length
                                })
                            }}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm text-neutral-600">
                            <i class="fa-regular fa-clock w-5 shrink-0"></i>
                            <span>{{
                                t('risks.settings.operation_threshold', {
                                    value: setting.operationThreshold
                                })
                            }}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm text-neutral-600 underline">
                            <i class="fa-solid fa-building w-5 shrink-0"></i>
                            <span>{{
                                setting.organizationUnits?.length
                                    ? t('risks.settings.org_units_linked', {
                                          count: setting.organizationUnits.length
                                      })
                                    : t('risks.settings.org_units_none')
                            }}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm text-neutral-600">
                            <i class="fa-regular fa-calendar w-5 shrink-0"></i>
                            <span>{{
                                t('risks.settings.review_period', {
                                    value: formatReviewPeriodLabel(setting.review)
                                })
                            }}</span>
                        </div>
                    </div>
                </div>
                <div v-if="loadingSetting" class="flex justify-center items-center h-full">
                    <Spinner width="5" />
                </div>
                <div
                    class="bg-white rounded-lg border border-neutral-200 p-6"
                    v-else-if="riskSettings.length === 0"
                >
                    <h3>{{ t('risks.settings.empty_matrices') }}</h3>
                </div>
            </div>
        </div>
        <div id="activities-section" v-if="activeTab === 2">
            <div class="p-2 w-full flex justify-start">
                <Can :subjects="['risk_activities']" :actions="['create']">
                    <AppButton
                        buttonStyle="primary"
                        class="flex items-center gap-2"
                        :href="addActivityHref"
                        test-id="add-activity-button"
                    >
                        <i class="fa-solid fa-plus"></i>
                        <span>{{ t('risks.settings.add_activity') }}</span>
                    </AppButton>
                </Can>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6" test-id="activities-list">
                <div v-if="loadingActivity" class="flex justify-center items-center h-full">
                    <Spinner width="5" />
                </div>
                <div
                    class="bg-white rounded-lg border border-neutral-200 p-6"
                    v-for="activity in riskActivities"
                    :key="activity.id"
                    :test-id="`activity-card-${activity.id}`"
                >
                    <div class="flex justify-between items-start mb-4">
                        <h3 test-id="activity-card-name">{{ activity.name }}</h3>
                        <div class="flex gap-2">
                            <Can :subjects="['risk_activities']" :actions="['update']">
                                <AppButton
                                    buttonStyle="secondary"
                                    class="p-2"
                                    :href="riskPaths.activityEdit(processId, activity.id, riskPaths.settings(processId, 2))"
                                    :test-id="`activity-edit-${activity.id}`"
                                >
                                    <i class="fa-solid fa-pen text-neutral-600"></i>
                                </AppButton>
                            </Can>
                            <Can :subjects="['risk_activities']" :actions="['delete']">
                                <AppButton
                                    buttonStyle="secondary"
                                    class="p-2"
                                    @click="deleteActivity(activity.id)"
                                    :warn-before="t('risks.settings.delete_activity_warn')"
                                    :test-id="`activity-delete-${activity.id}`"
                                >
                                    <i class="fa-solid fa-trash text-neutral-600"></i>
                                </AppButton>
                            </Can>
                        </div>
                    </div>
                    <div class="space-y-3 mb-4">
                        <div class="flex items-center text-sm text-neutral-600">
                            <span test-id="activity-card-created-by">{{
                                t('risks.settings.created_by', {
                                    fname: activity.createdBy.fname,
                                    lname: activity.createdBy.lname
                                })
                            }}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm text-neutral-600">
                            <i class="fa-solid fa-building w-5 shrink-0"></i>
                            <span test-id="activity-card-ou-count">{{
                                activity.activityOrganizationUnits?.length
                                    ? t('risks.settings.org_units_linked', {
                                          count: activity.activityOrganizationUnits.length
                                      })
                                    : t('risks.settings.org_units_none')
                            }}</span>
                        </div>
                        <div class="flex items-center gap-2 text-sm text-neutral-600">
                            <i class="fa-regular fa-calendar w-5 shrink-0"></i>
                            <span test-id="activity-card-created-at">{{
                                t('risks.settings.created_at', {
                                    date: formatActivityDate(activity.createdAt)
                                })
                            }}</span>
                        </div>
                    </div>
                </div>
                <div
                    class="bg-white rounded-lg border border-neutral-200 p-6"
                    v-if="riskActivities.length === 0"
                >
                    <h3>{{ t('risks.settings.empty_activities') }}</h3>
                </div>
            </div>
        </div>
        <div id="risk-types-section" v-if="activeTab === 3">
            <Can subject="risk_types" :actions="['read']" showIfNoPermission>
                <RiskTypes />
            </Can>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { DateTime } from 'luxon'
import Tabs from '../Tabs.vue'
import AppButton from '../AppButton.vue'
import BreadCrums from '../breadCrums.vue'
import { apiGet, apiDelete } from '../../util/api'
import type { RiskActivity, RiskFactor, RiskRange, RiskSetting } from '../../util/interfaces'
import { useAuthStore } from '../../stores/auth'
import { useDialog } from '../../stores/dialog'
import AddRange from './add-range.vue'
import { useRoute, useRouter } from 'vue-router'
import Can from '../Can.vue'
import { useToast } from '@/stores/notification'
import Spinner from '../Spinner.vue'
import { formatApiErrorMessage } from '@/util/util'
import RiskTypes from './risk-types.vue'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'

const { t, locale, te } = useI18n()

function formatReviewPeriodLabel(period: string | undefined) {
    if (!period) return ''
    const key = `risks.add_matrix.period_${String(period).toLowerCase()}`
    return te(key) ? t(key) : period
}
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const processId = computed(() => resolveProcessId(route))
const addFactorHref = computed(() =>
    processId.value ? riskPaths.factors(processId.value) : PROCESS_ROOT
)
const addMatrixHref = computed(() =>
    processId.value ? riskPaths.matrix(processId.value) : PROCESS_ROOT
)
const addActivityHref = computed(() =>
    processId.value
        ? riskPaths.activities(processId.value, riskPaths.settings(processId.value, 2))
        : PROCESS_ROOT
)
const activeTab = ref(parseInt((route.query.currentTab as string) || '0'))
const riskFactors = ref<RiskFactor[]>([])
const riskRanges = ref<RiskRange[]>([])
const dialog = useDialog()
const riskSettings = ref<RiskSetting[]>([])
const riskActivities = ref<RiskActivity[]>([])
const toast = useToast()
const loadingFactor = ref(true)
const loadingRange = ref(true)
const loadingSetting = ref(true)
const loadingActivity = ref(true)

const crumbs = computed(() => {
    void locale.value
    return riskCrumbs(t, processId.value, [
        {
            name: t('risks.settings.breadcrumb_settings'),
            path: '',
            icon: 'fa-solid fa-gear'
        }
    ])
})

const settingTabs = computed(() => [
    t('risks.settings.tab_risk'),
    t('risks.settings.tab_matrix'),
    t('risks.settings.tab_activities'),
    t('risks.settings.tab_risk_types')
])

const formatActivityDate = (ts: number) => {
    const lang = locale.value === 'ar' ? 'ar' : 'en'
    return DateTime.fromMillis(+ts).setZone('utc').setLocale(lang).toFormat('dd MMM yyyy HH:mm')
}

watch(activeTab, (newTab) => {
    router.replace({ query: { ...route.query, currentTab: newTab.toString() } })
})

const fetchRiskFactors = async () => {
    try {
        const response = await apiGet<RiskFactor[]>('/risks/factors', authStore)
        riskFactors.value = response
    } catch (error) {
        console.error('Error fetching risk factors:', error)
    } finally {
        loadingFactor.value = false
    }
}

const fetchRiskSettings = async () => {
    try {
        const response = await apiGet<RiskSetting[]>('/risks/settings', authStore)
        riskSettings.value = response
    } catch (error) {
        console.error('Error fetching risk settings:', error)
    } finally {
        loadingSetting.value = false
    }
}
const fetchRiskRanges = async () => {
    try {
        const response = await apiGet<RiskRange[]>('/risks/ranges', authStore)
        riskRanges.value = response
    } catch (error) {
        console.error('Error fetching risk ranges:', error)
    } finally {
        loadingRange.value = false
    }
}

const fetchRiskActivities = async () => {
    try {
        const response = await apiGet<any[]>('/risks/activities', authStore)
        riskActivities.value = response
    } catch (error) {
        console.error('Error fetching risk activities:', error)
    } finally {
        loadingActivity.value = false
    }
}

const deleteFactor = async (id: number) => {
    try {
        await apiDelete(`/risks/factors/${id}`, authStore)
        toast.showToast(t('common.success'), t('risks.settings.toast_factor_deleted'), 'success')
        await fetchRiskFactors()
    } catch (error: any) {
        const message =
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
            t('risks.settings.toast_factor_delete_failed')
        toast.showToast(t('common.error'), message, 'error')
    }
}

const openAddRangeModal = (range?: RiskRange) => {
    dialog.openDialog(AddRange, {
        onSave: async () => {
            await fetchRiskRanges()
            dialog.closeDialog()
        },
        onCancel: () => {
            dialog.closeDialog()
        },
        existingRange: range
    })
}

const deleteRange = async (id: number) => {
    try {
        await apiDelete(`/risks/ranges/${id}`, authStore)
        toast.showToast(t('common.success'), t('risks.settings.toast_range_deleted'), 'success')
        await fetchRiskRanges()
    } catch (error: any) {
        console.error('Error deleting risk range:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                t('risks.settings.toast_range_delete_failed'),
            'error'
        )
    }
}

const deleteActivity = async (id: number) => {
    try {
        await apiDelete(`/risks/activities/${id}`, authStore)
        toast.showToast(t('common.success'), t('risks.settings.toast_activity_deleted'), 'success')
        await fetchRiskActivities()
    } catch (err: any) {
        console.error('Error deleting risk activity:', err)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err?.response?.data, t, 'errors.risk') ||
                t('risks.settings.toast_activity_delete_failed'),
            'error'
        )
    }
}

const deleteMatrix = async (id: number) => {
    try {
        await apiDelete(`/risks/settings/${id}`, authStore)
        toast.showToast(t('common.success'), t('risks.settings.toast_matrix_deleted'), 'success')
        await fetchRiskSettings()
    } catch (err: any) {
        console.error('Error deleting risk setting:', err)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err?.response?.data, t, 'errors.risk') ||
                t('risks.settings.toast_matrix_delete_failed'),
            'error'
        )
    }
}

onMounted(() => {
    fetchRiskFactors()
    fetchRiskRanges()
    fetchRiskSettings()
    fetchRiskActivities()
})
</script>
