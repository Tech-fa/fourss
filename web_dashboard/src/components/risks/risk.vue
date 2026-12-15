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

                    <ScoreCards
                        :inherent-rpn="risk?.inherentRpn"
                        :current-rpn="currentRpnView"
                        :residual-rpn="risk?.residualRpn"
                        :score-warnings="risk?.scoreWarnings"
                        :ranges="ranges"
                        :can-assign-rpn="true"
                        :monitored="risk?.status === 'monitored'"
                        @edit="openRpnModal"
                        @view-source="openRpnSourceView"
                    />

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
                            parent-type="risk"
                            :parent-id="String(riskId)"
                            :organization-unit-id="firstInheritedTeamId(assessment) || 0"
                            :can-edit="risk?.status !== 'monitored'"
                            parent-permission-subject="risks"
                        />
                    </div>

                    <div v-else-if="currentTab === 1" test-id="existing-controls-tab-panel">
                        <RiskControls
                            :assessment-id="String(assessmentId)"
                            :risk-id="String(riskId)"
                            :can-edit="risk?.status !== 'monitored'"
                            :initial-controls="risk?.controls"
                        />
                    </div>
                </div>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrumbs from '../breadCrums.vue'
import Spinner from '../Spinner.vue'
import AppButton from '../AppButton.vue'
import { apiGet, apiPut } from '../../util/api'
import { useAuthStore } from '../../stores/auth'
import { useToast } from '../../stores/notification'
import type {
    Risk,
    RiskStatus,
    RiskAssessment,
    RiskFactor,
    RiskFactorScale,
    RpnView
} from '../../util/interfaces'
import { useDialog } from '../../stores/dialog'
import AddRpn from './add-rpn.vue'
import RpnSourceView from './rpn-source-view.vue'
import ImmediateActions from '../common/immediate-actions.vue'
import Can from '../Can.vue'
import Tabs from '../Tabs.vue'
import ScoreCards from './score-cards.vue'
import RiskControls from './risk-controls.vue'
import type { ScoreCardStage } from './score-cards'
import { formatApiErrorMessage } from '@/util/util'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'
import { firstInheritedTeamId } from './inherited-teams'
import { assignRiskRpn, RISKS_ERROR_I18N_PREFIX } from './endpoints'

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
const risk = ref<Risk>()
const assessment = ref<RiskAssessment | null>(null)
const currentTab = ref(0)
const tabs = computed(() => {
    void locale.value
    return [
        t('risks.risk_detail.tab_immediate_actions'),
        t('risks.risk_detail.tab_existing_controls')
    ]
})
const tabTestIds = ['risk-immediate-actions-tab', 'risk-existing-controls-tab']

const threshold = computed(() => assessment.value?.riskSetting?.operationThreshold)

const currentRpnView = computed(() => {
    const r = risk.value
    if (!r) return null
    return (r.currentRpn ?? r.initialRpn ?? null) as RpnView | null
})

const showControlsAdvisory = computed(() => {
    const r = risk.value
    const th = threshold.value
    if (!r || th == null) return false
    const score = currentRpnView.value?.score
    return r.status === 'open' && score != null && Number(score) >= th
})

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

const formatDate = (timestamp: number | undefined) => {
    if (!timestamp) return '-'
    const loc = locale.value?.toLowerCase().startsWith('ar') ? 'ar' : 'en-US'
    return new Date(+timestamp).toLocaleDateString(loc, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    })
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

const ranges = computed(() => assessment.value?.riskSetting?.riskRanges)

const rpnForStage = (stage: ScoreCardStage): RpnView | null | undefined => {
    if (!risk.value) return null
    if (stage === 'inherent') return risk.value.inherentRpn as RpnView | undefined
    if (stage === 'current') return currentRpnView.value
    return risk.value.residualRpn as RpnView | undefined
}

const openRpnModal = (stage: ScoreCardStage) => {
    const initial = rpnForStage(stage)
    dialog.openDialog(AddRpn, {
        factors: factors.value,
        threshold: threshold.value,
        stage,
        initialData: initial
            ? { scaleIds: initial.scaleIds, rpn: initial.score }
            : undefined,
        confirm: async (values: { rpn: number; scaleIds: string[] }) => {
            try {
                await assignRiskRpn(
                    String(assessmentId),
                    String(riskId),
                    { type: stage, scaleIds: values.scaleIds },
                    authStore
                )

                toast.showToast(
                    t('common.success'),
                    t('risks.risk_detail.toast_rpn_saved', { stage: t(`risks.score_cards.stage_${stage}`) }),
                    'success'
                )
                await fetchRisk()
            } catch (error: any) {
                console.error('Error saving RPN:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, RISKS_ERROR_I18N_PREFIX) ||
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

const openRpnSourceView = (stage: ScoreCardStage) => {
    const rpn = rpnForStage(stage)
    if (!rpn) return

    dialog.openDialog(RpnSourceView, {
        rpn,
        stage,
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