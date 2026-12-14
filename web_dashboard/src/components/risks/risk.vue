<template>
    <div id="root" class="min-h-screen bg-neutral-50">
        <BreadCrumbs :crumbs="crumbs">
            <div class="flex items-center gap-2">
                <Can :subjects="['risks']" :actions="['update']">
                    <AppButton
                        buttonStyle="secondary"
                        :href="riskEditHref"
                        test-id="edit-risk-button"
                    >
                        <i class="fa-solid fa-pen-to-square"></i>
                        <span class="ml-2">{{ t('risks.risk_detail.edit_risk') }}</span>
                    </AppButton>
                </Can>
            </div>
        </BreadCrumbs>

        <main id="main-content" class="container mx-auto px-4 py-6">
            <div v-if="loading" class="flex justify-center items-center h-64">
                <Spinner width="3" />
            </div>

            <div v-else id="risk-list" class="space-y-6">
                <div class="bg-white rounded-lg shadow p-6 space-y-4">
                    <div class="flex items-center justify-between">
                        <div class="space-y-1">
                            <h2 class="text-lg">{{ risk?.name }}</h2>
                            <div class="flex items-center gap-2 text-sm text-neutral-600">
                                <span>{{ t('risks.risk_detail.meta_created_by') }}</span>
                                <div class="flex items-center gap-2">
                                    <span
                                        >{{ risk?.createdBy?.fname }}
                                        {{ risk?.createdBy?.lname }}</span
                                    >
                                </div>
                                <span
                                    >{{ t('risks.risk_detail.meta_on') }}
                                    {{ formatDate(risk?.createdAt) }}</span
                                >
                            </div>
                        </div>
                        <div class="flex items-center gap-3">
                            <span
                                :class="getRiskStatusClass(risk?.status)"
                                class="px-3 py-1 rounded-full text-sm"
                                >{{ formatRiskStatus(risk?.status) }}</span
                            >
                            <Can :subjects="['risks']" :actions="['update']">
                                <AppButton
                                    buttonStyle="secondary"
                                    @click="changeRiskStatus"
                                    v-if="risk?.status === 'open' || risk?.status === 'monitored'"
                                    :warn-before="statusChangeWarnMessage"
                                    :test-id="
                                        risk?.status === 'open'
                                            ? 'mark-monitored-button'
                                            : 'reopen-risk-button'
                                    "
                                >
                                    <span v-if="risk?.status === 'open'">
                                        <i class="fa-solid fa-check"></i>
                                        {{ t('risks.risk_detail.mark_monitored') }}
                                    </span>
                                    <span v-else>
                                        <i class="fa-solid fa-rotate-left"></i>
                                        {{ t('risks.risk_detail.reopen') }}
                                    </span>
                                </AppButton>
                            </Can>
                        </div>
                    </div>

                    <div class="flex items-center flex-wrap gap-3">
                        <Can :subjects="['risks']" :actions="['assign_rpn']">
                            <AppButton
                                buttonStyle="secondary"
                                v-if="!risk?.initialRpn?.score"
                                @click="openRpnModal('pre')"
                                type="button"
                                test-id="add-pre-rpn-button"
                            >
                                {{ t('risks.risk_detail.add_pre_rpn') }}
                            </AppButton>
                        </Can>
                        <span
                            v-if="risk?.initialRpn?.score"
                            class="px-3 py-1 bg-neutral-200 rounded-full text-sm flex items-center gap-2"
                            test-id="pre-rpn-chip"
                            >{{ t('risks.risk_detail.pre_rpn_chip') }}
                            <div
                                class="w-4 h-4 rounded-full"
                                :style="{
                                    backgroundColor:
                                        assessment?.riskSetting?.riskRanges.find(
                                            (range) =>
                                                range.min <=
                                                    (risk?.initialRpn?.score as number) &&
                                                range.max >= (risk?.initialRpn?.score as number)
                                        )?.range.color
                                }"
                            ></div>
                            <span test-id="pre-rpn-score">{{ risk?.initialRpn?.score }}</span>
                            <span test-id="pre-rpn-range">{{
                                assessment?.riskSetting?.riskRanges.find(
                                    (range: RiskRangeSetting) =>
                                        range.min <= (risk?.initialRpn?.score as number) &&
                                        range.max >= (risk?.initialRpn?.score as number)
                                )?.range.title
                            }}</span>
                            <Can :subjects="['risks']" :actions="['read']">
                                <span
                                    class="cursor-pointer"
                                    @click="openRpnSourceView('pre')"
                                    test-id="view-pre-rpn-source-button"
                                    :title="t('risks.risk_detail.title_view_rpn_source')"
                                >
                                    <i class="fa-solid fa-eye"></i>
                                </span>
                            </Can>
                            <Can :subjects="['risks']" :actions="['assign_rpn']">
                                <span
                                    class="cursor-pointer"
                                    @click="openRpnModal('pre')"
                                    v-if="risk?.status != 'monitored'"
                                    test-id="edit-pre-rpn-button"
                                    :title="t('risks.risk_detail.title_edit_pre_rpn')"
                                >
                                    <i class="fa-solid fa-pen-to-square"></i>
                                </span>
                            </Can>
                        </span>

                        <Can :subjects="['risks']" :actions="['assign_rpn']">
                            <AppButton
                                buttonStyle="secondary"
                                v-if="!!risk?.initialRpn?.score && !risk?.residualRpn"
                                @click="openRpnModal('post')"
                                type="button"
                                test-id="add-post-rpn-button"
                            >
                                {{ t('risks.risk_detail.add_post_rpn') }}
                            </AppButton>
                        </Can>
                        <span
                            v-if="risk?.residualRpn?.score"
                            class="px-3 py-1 bg-neutral-200 rounded-full text-sm flex items-center gap-2"
                            test-id="post-rpn-chip"
                            >{{ t('risks.risk_detail.post_rpn_chip') }}
                            <div
                                class="w-4 h-4 rounded-full"
                                :style="{
                                    backgroundColor:
                                        assessment?.riskSetting?.riskRanges.find(
                                            (range) =>
                                                range.min <=
                                                    (risk?.residualRpn?.score as number) &&
                                                range.max >=
                                                    (risk?.residualRpn?.score as number)
                                        )?.range.color
                                }"
                            ></div>
                            <span test-id="post-rpn-score">{{ risk?.residualRpn?.score }}</span>
                            <span test-id="post-rpn-range">
                                {{
                                    assessment?.riskSetting?.riskRanges.find(
                                        (range) =>
                                            (risk?.residualRpn?.score ?? 0) >= range.min &&
                                            (risk?.residualRpn?.score ?? 0) <= range.max
                                    )?.range.title
                                }}
                            </span>
                            <Can :subjects="['risks']" :actions="['read']">
                                <span
                                    class="cursor-pointer"
                                    @click="openRpnSourceView('post')"
                                    test-id="view-post-rpn-source-button"
                                    :title="t('risks.risk_detail.title_view_rpn_source')"
                                >
                                    <i class="fa-solid fa-eye"></i>
                                </span>
                            </Can>
                            <Can :subjects="['risks']" :actions="['assign_rpn']">
                                <span
                                    class="cursor-pointer"
                                    @click="openRpnModal('post')"
                                    test-id="edit-post-rpn-button"
                                    :title="t('risks.risk_detail.title_edit_post_rpn')"
                                >
                                    <i class="fa-solid fa-pen-to-square"></i>
                                </span>
                            </Can>
                        </span>
                    </div>

                    <div class="grid grid-cols-2 gap-6">
                        <div>
                            <h3 class="mb-2">{{ t('risks.assessment_detail.col_causes') }}</h3>
                            <ul class="space-y-2">
                                <li
                                    v-for="cause in risk?.causes"
                                    :key="cause"
                                    class="flex items-start gap-2 min-w-0"
                                >
                                    <i class="fa-solid fa-circle-dot text-xs mt-1 flex-shrink-0"></i>
                                    <span class="block break-all whitespace-normal">
                                        {{ cause }}
                                    </span>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h3 class="mb-2">{{ t('risks.assessment_detail.col_effects') }}</h3>
                            <ul class="space-y-2">
                                <li
                                    v-for="effect in risk?.effects"
                                    :key="effect"
                                    class="flex items-start gap-2 min-w-0"
                                >
                                    <i class="fa-solid fa-circle-dot text-xs mt-1 flex-shrink-0"></i>
                                    <span class="block break-all whitespace-normal">
                                        {{ effect }}
                                    </span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div class="bg-white rounded-lg shadow p-6">
                    <Tabs
                        v-model="currentTab"
                        :tabs="tabs"
                        :test-ids="tabTestIds"
                    />

                    <div
                        v-if="currentTab === 0"
                        id="immediate-actions"
                        test-id="risk-immediate-actions-list"
                    >
                        <div
                            v-if="showControlsAdvisory"
                            class="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mb-3"
                            test-id="controls-advisory-banner"
                        >
                            <i class="fa-solid fa-triangle-exclamation mt-0.5"></i>
                            <span>{{ t('risks.risk_detail.controls_advisory') }}</span>
                        </div>

                        <ImmediateActions
                            layout="cards"
                            :entityId="String(riskId)"
                            :parentEntity="riskImmediateActionParent"
                            :organizationUnitId="firstInheritedTeamId(assessment) || 0"
                            :canEdit="true"
                            :borderless="true"
                            :showFilters="false"
                            cardVariant="risk"
                            permissionSubject="risk_operational_controls"
                            parentPermissionSubject="risks"
                        />
                    </div>

                    <div
                        v-else-if="currentTab === 1"
                        id="long-term-controls"
                        test-id="long-term-controls-list"
                    >
                        <div class="flex items-center justify-end mb-3">
                            <Can :subjects="['risks']" :actions="['update']">
                                <Can :subjects="['universal_controls']" :actions="['read', 'read_own']">
                                    <AppButton
                                        buttonStyle="secondary"
                                        type="button"
                                        @click="openLinkUniversalControlModal"
                                        test-id="link-universal-control-button"
                                    >
                                        {{ t('risks.risk_detail.link_universal_control') }}
                                    </AppButton>
                                </Can>
                            </Can>
                        </div>

                        <div
                            v-if="showStandingControlsAdvisory"
                            class="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mb-3"
                            test-id="standing-controls-advisory"
                        >
                            <i class="fa-solid fa-triangle-exclamation mt-0.5"></i>
                            <span>{{ t('risks.risk_detail.standing_controls_advisory') }}</span>
                        </div>

                        <div
                            v-if="!(risk?.universalControlLinks?.length)"
                            class="text-sm text-neutral-500"
                            test-id="long-term-controls-empty"
                        >
                            {{ t('risks.risk_detail.long_term_controls_empty') }}
                        </div>

                        <div class="space-y-3">
                            <div
                                v-for="link in risk?.universalControlLinks"
                                :key="link.id"
                                class="bg-neutral-50 p-4 rounded-md"
                                :test-id="`long-term-control-card-${link.id}`"
                            >
                                <div class="flex items-center justify-between mb-2">
                                    <div class="flex items-center gap-3 min-w-0">
                                        <a
                                            :href="`/act/controls/${link.universalControl.id}`"
                                            class="text-neutral-900 hover:underline truncate"
                                            :test-id="`long-term-control-link-${link.id}`"
                                        >
                                            {{ link.universalControl.name }}
                                        </a>
                                        <span
                                            :class="getUniversalControlStatusClass(
                                                link.universalControl.status
                                            )"
                                            class="px-2 py-1 text-sm rounded shrink-0"
                                        >
                                            {{ formatUniversalControlStatus(link.universalControl.status) }}
                                        </span>
                                    </div>
                                    <Can :subjects="['risks']" :actions="['update']">
                                        <AppButton
                                            buttonStyle="secondary"
                                            class="!p-1"
                                            type="button"
                                            @click="unlinkUniversalControl(link.id)"
                                            :warn-before="t('risks.risk_detail.unlink_uc_confirm')"
                                            :test-id="`unlink-universal-control-${link.id}`"
                                        >
                                            <i class="fa-solid fa-link-slash"></i>
                                        </AppButton>
                                    </Can>
                                </div>
                                <div class="grid grid-cols-2 gap-4 text-sm text-neutral-600">
                                    <div>
                                        <span class="font-medium text-neutral-800">
                                            {{ t('risks.risk_detail.uc_frequency') }}:
                                        </span>
                                        {{ formatUniversalControlFrequency(link.universalControl) }}
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <span class="font-medium text-neutral-800">
                                            {{ t('risks.risk_detail.assigned_to') }}:
                                        </span>
                                        <template v-if="link.universalControl.assignee">
                                            <MemberIcon
                                                :member="{
                                                    fname: link.universalControl.assignee.fname,
                                                    lname: link.universalControl.assignee.lname,
                                                    image: '',
                                                    index: 3
                                                }"
                                            />
                                            <span>
                                                {{ link.universalControl.assignee.fname }}
                                                {{ link.universalControl.assignee.lname }}
                                            </span>
                                        </template>
                                        <span v-else>—</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter, useRoute } from 'vue-router'
import BreadCrumbs from '../breadCrums.vue'
import Spinner from '../Spinner.vue'
import AppButton from '../AppButton.vue'
import { apiGet, apiPut, apiPost, apiDelete } from '../../util/api'
import { useAuthStore } from '../../stores/auth'
import { useToast } from '../../stores/notification'
import type {
    Risk,
    RiskStatus,
    RiskAssessment,
    ReviewPeriod,
    RiskFactor,
    RiskFactorScale,
    RiskRangeSetting
} from '../../util/interfaces'
import { useDialog } from '../../stores/dialog'
import AddRpn from './add-rpn.vue'
import RpnSourceView from './rpn-source-view.vue'
import LinkUniversalControlModal from './link-universal-control-modal.vue'
import MemberIcon from '../memberIcon.vue'
import ImmediateActions from '../common/immediate-actions.vue'
import Can from '../Can.vue'
import Tabs from '../Tabs.vue'
import { formatApiErrorMessage } from '@/util/util'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'
import { firstInheritedTeamId } from './inherited-teams'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()
const { t, locale, te } = useI18n()
const assessmentId = route.params.id
const riskId = route.params.riskId
const processId = computed(() => resolveProcessId(route))
const riskEditHref = computed(() =>
    processId.value
        ? riskPaths.riskEdit(processId.value, assessmentId, String(riskId), true)
        : PROCESS_ROOT
)
const riskImmediateActionParent = computed(
    () => `risks/assessments/${String(assessmentId)}/risks`
)

const crumbs = computed(() => {
    void locale.value
    return riskCrumbs(t, processId.value, [
        {
            name: t('risks.assessment_form.breadcrumb_risk_assessment'),
            path: processId.value
                ? riskPaths.assessmentView(processId.value, assessmentId)
                : PROCESS_ROOT,
            icon: 'fa-solid fa-clipboard-list',
            'test-id': 'assessment-breadcrumb'
        },
        {
            name: t('risks.risk_detail.breadcrumb_view_risk'),
            icon: 'fa-solid fa-eye',
            'test-id': 'view-risk-breadcrumb'
        }
    ])
})

const statusChangeWarnMessage = computed(() => {
    void locale.value
    if (risk.value?.status === 'open') {
        return t('risks.risk_detail.warn_monitored')
    }
    if (risk.value?.status === 'monitored') {
        return t('risks.risk_detail.warn_reopen')
    }
    return ''
})

const loading = ref(true)
const error = ref<string | null>(null)
const risk = ref<Risk>()
const assessment = ref<RiskAssessment | null>(null)
const universalControlsEnabled = false
const currentTab = ref(0)
const tabs = computed(() => {
    void locale.value
    const base = [t('risks.risk_detail.tab_immediate_actions')]
    if (universalControlsEnabled) {
        base.push(t('risks.risk_detail.tab_long_term_controls'))
    }
    return base
})
const tabTestIds = ['risk-immediate-actions-tab', 'risk-long-term-controls-tab']

const showControlsAdvisory = computed(() => {
    const r = risk.value
    const threshold = assessment.value?.riskSetting?.operationThreshold
    if (!r || threshold == null) return false
    return (
        r.status === 'open' &&
        !!r.initialRpn?.score &&
        r.initialRpn.score >= threshold
    )
})

const showStandingControlsAdvisory = computed(() => {
    const r = risk.value
    if (!r) return false
    const hasLinks = (r.universalControlLinks?.length ?? 0) > 0
    if (hasLinks) return false
    return !!r.residualRpn?.score || r.status === 'monitored'
})

const resetRpn = (type: 'pre' | 'post') => {
    if (type === 'pre') {
        ;(risk.value as Risk).initialRpn.score = 0
    } else {
        ;(risk.value as Risk).residualRpn.score = 0
    }
}

const getRiskStatusClass = (status: RiskStatus | undefined) => {
    switch (status) {
        case 'open':
            return 'bg-blue-100 text-blue-800'
        case 'monitored':
            return 'bg-green-100 text-green-800'
        default:
            return 'bg-neutral-100 text-neutral-800'
    }
}

const changeRiskStatus = async () => {
    const nextStatus = risk.value?.status === 'open' ? 'monitored' : 'open'
    await apiPut(
        `/risks/assessments/${assessmentId}/risks/${riskId}/status`,
        { status: nextStatus },
        authStore
    )

    await fetchRisk()
}

const formatRiskStatus = (status: RiskStatus | undefined) => {
    if (!status) return t('risks.risk_status.unknown')
    const key = `risks.risk_status.${status}`
    if (te(key)) return t(key)
    return status
        .split('_')
        .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
}

const getUniversalControlStatusClass = (status: string) => {
    switch (status) {
        case 'active':
            return 'bg-green-100 text-green-800'
        case 'paused':
            return 'bg-yellow-100 text-yellow-800'
        case 'retired':
            return 'bg-neutral-200 text-neutral-700'
        case 'draft':
            return 'bg-blue-100 text-blue-800'
        default:
            return 'bg-neutral-100 text-neutral-800'
    }
}

const formatUniversalControlStatus = (status: string) => {
    const key = `controls.status.${status}`
    if (te(key)) return t(key)
    return status
}

const formatUniversalControlFrequency = (control: {
    monitoringFrequency: string
    customFrequencyMonths?: number
}) => {
    if (
        control.monitoringFrequency === 'custom_interval' &&
        control.customFrequencyMonths
    ) {
        return t('controls.frequency.custom_months', {
            count: control.customFrequencyMonths
        })
    }
    const key = `controls.frequency.${control.monitoringFrequency}`
    if (te(key)) return t(key)
    return control.monitoringFrequency
}

const openLinkUniversalControlModal = () => {
    dialog.openDialog(LinkUniversalControlModal, {
        linkedUniversalControlIds: (risk.value?.universalControlLinks || []).map(
            (link) => link.universalControlId || link.universalControl.id
        ),
        onCancel: () => dialog.closeDialog(),
        onSave: async (universalControlId: string) => {
            try {
                await apiPost(
                    `/risks/assessments/${assessmentId}/risks/${riskId}/universal-controls`,
                    { universalControlIds: [universalControlId] },
                    authStore
                )
                toast.showToast(
                    t('common.success'),
                    t('risks.risk_detail.toast_uc_linked'),
                    'success'
                )
                dialog.closeDialog()
                await fetchRisk()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                        t('risks.risk_detail.toast_uc_link_failed'),
                    'error'
                )
                throw error
            }
        }
    })
}

const unlinkUniversalControl = async (linkId: string) => {
    try {
        await apiDelete(
            `/risks/assessments/${assessmentId}/risks/${riskId}/universal-controls/${linkId}`,
            authStore
        )
        toast.showToast(
            t('common.success'),
            t('risks.risk_detail.toast_uc_unlinked'),
            'success'
        )
        await fetchRisk()
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                t('risks.risk_detail.toast_uc_unlink_failed'),
            'error'
        )
    }
}

const formatDate = (timestamp: number | undefined) => {
    if (!timestamp) return '-'
    const loc = locale.value?.toLowerCase().startsWith('ar') ? 'ar' : 'en-US'
    return new Date(+timestamp).toLocaleDateString(loc, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    })
}

const formatReviewPeriod = (period: ReviewPeriod | undefined) => {
    if (!period) return '-'
    return period.charAt(0).toUpperCase() + period.slice(1)
}

const fetchRisk = async () => {
    try {
        loading.value = true

        const response = await apiGet<Risk>(
            `/risks/assessments/${assessmentId}/risks/${riskId}`,
            authStore
        )
        risk.value = response
    } catch (err) {
        console.error('Error fetching risk:', err)
        toast.showToast(t('common.error'), t('risks.risk_detail.toast_load_failed'), 'error')
    } finally {
        loading.value = false
    }
}

const fetchAssessment = async () => {
    apiGet<RiskAssessment>(`/risks/assessments/${assessmentId}`, authStore).then((res) => {
        assessment.value = res
    })
}

const factors = computed(() => {
    if (!assessment.value) return []
    const factorScales = assessment.value?.riskSetting?.riskFactorScales || []
    const groupedScales = factorScales.reduce(
        (acc, scale) => {
            const factor = scale.riskFactorScale.factor as RiskFactor
            if (!acc[factor.title || '']) {
                acc[factor.title || ''] = []
            }
            acc[factor.title || ''].push(scale.riskFactorScale)
            return acc
        },
        {} as Record<string, RiskFactorScale[]>
    )

    return groupedScales
})

const ranges = computed(() => {
    if (!assessment.value) return []
    return assessment.value?.riskSetting?.riskRanges
})

const preColor = computed(() => {
    if (!assessment.value || !risk.value?.initialRpn?.score) return ''
    const range = ranges.value.find(
        (range) =>
            (risk.value?.initialRpn?.score ?? 0) >= range.min &&
            (risk.value?.initialRpn?.score ?? 0) <= range.max
    )
    return range?.range.color
})

const postColor = computed(() => {
    if (!assessment.value || !risk.value?.residualRpn?.score) return ''
    const range = ranges.value.find(
        (range) =>
            (risk.value?.residualRpn?.score ?? 0) >= range.min &&
            (risk.value?.residualRpn?.score ?? 0) <= range.max
    )
    return range?.range.color
})

const openRpnModal = (type: 'pre' | 'post') => {
    dialog.openDialog(AddRpn, {
        factors: factors.value,
        initialData: type == 'pre' ? risk.value?.initialRpn : risk.value?.residualRpn,
        confirm: async (values: any) => {
            try {
                await apiPut(
                    `/risks/assessments/${assessmentId}/risks/${riskId}/rpn`,
                    {
                        type,
                        score: values.rpn,
                        factorIds: values.factors
                    },
                    authStore
                )

                toast.showToast(
                    t('common.success'),
                    type === 'pre'
                        ? t('risks.risk_detail.toast_rpn_pre_saved')
                        : t('risks.risk_detail.toast_rpn_post_saved'),
                    'success'
                )
                await fetchRisk()
            } catch (error: any) {
                console.error('Error saving RPN:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                        t('risks.risk_detail.toast_rpn_save_failed'),
                    'error'
                )
            }

            dialog.closeDialog()
        },
        cancel: () => {
            dialog.closeDialog()
        }
    })
}

const openRpnSourceView = (type: 'pre' | 'post') => {
    const rpn = type === 'pre' ? risk.value?.initialRpn : risk.value?.residualRpn
    if (!rpn) return

    dialog.openDialog(RpnSourceView, {
        rpn,
        type,
        factors: factors.value,
        close: () => {
            dialog.closeDialog()
        }
    })
}

onMounted(() => {
    fetchRisk()
    fetchAssessment()
})
</script>
