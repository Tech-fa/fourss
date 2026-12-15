<template>
    <BreadCrums :crumbs="crumbs">
        <div class="flex items-center space-x-4">
            <div class="flex gap-4">
                <Can :subjects="['risk_assessments']" :actions="['update']">
                    <AppButton
                        buttonStyle="secondary"
                        class="flex items-center gap-2"
                        :href="assessmentEditHref"
                        test-id="edit-assessment-button"
                    >
                        <i class="fa-solid fa-pen-to-square"></i>
                        {{ t('risks.assessment_detail.edit_assessment') }}
                    </AppButton>
                </Can>
            </div>
        </div>
    </BreadCrums>

    <main id="main-content" class="p-6">
        <div v-if="loading" class="flex justify-center items-center h-64">
            <Spinner width="5" />
        </div>

        <template v-else-if="assessment">
            <div
                class="bg-white rounded-lg shadow-lg p-6 space-y-6"
                test-id="assessment-view"
            >
                <h1 class="text-xl text-neutral-900" test-id="assessment-name-value">
                    {{ assessment.name }}
                </h1>

                <!-- <Tabs v-model="currentTab" :tabs="tabs" :test-ids="tabTestIds" /> -->

                <div v-if="currentTab === 0" class="space-y-8" test-id="assessment-overview-tab">
                    <div id="assessment-details" class="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <div class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_activity')
                            }}</label>
                            <p class="text-lg" test-id="activity-name-value">
                                {{ assessment.activity?.name || t('risks.main.na') }}
                            </p>
                        </div>
                        <div class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_org_unit')
                            }}</label>
                            <p class="text-lg" test-id="org-unit-value">
                                {{
                                    inheritedTeamNames(assessment) || t('risks.main.na')
                                }}
                            </p>
                        </div>
                        <div class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_process')
                            }}</label>
                            <p class="text-lg" test-id="process-value">
                                <router-link
                                    v-if="assessment.process?.id"
                                    :to="`/context-of-organization/processes/${assessment.process.id}`"
                                    class="text-primary-700 hover:underline"
                                >
                                    {{
                                        assessment.process.code
                                            ? `${assessment.process.name} (${assessment.process.code})`
                                            : assessment.process.name
                                    }}
                                </router-link>
                                <span v-else>{{ t('risks.main.na') }}</span>
                            </p>
                        </div>
                        <div v-if="assessment.site" class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_site')
                            }}</label>
                            <p class="text-lg" test-id="site-value">
                                {{ siteLabel(assessment) }}
                            </p>
                        </div>
                        <div class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_risk_type')
                            }}</label>
                            <p class="text-lg" test-id="risk-type-value">
                                {{ assessment.riskType?.name || t('risks.main.na') }}
                            </p>
                        </div>
                    </div>
                    <div>
                        <div class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_created_by')
                            }}</label>
                            <div class="flex items-center gap-3">
                                <div>
                                    <p class="text-lg">
                                        {{
                                            `${assessment.createdBy?.fname || ''} ${assessment.createdBy?.lname || ''}`
                                        }}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div class="mb-6">
                                <label class="block text-sm text-neutral-600 mb-1">{{
                                    t('risks.assessment_detail.label_matrix')
                                }}</label>
                                <p
                                    class="text-lg cursor-pointer hover:underline"
                                    test-id="matrix-value"
                                    @click="
                                        router.push(
                                            processId
                                                ? riskPaths.matrixEdit(processId, assessment.riskSetting?.id)
                                                : PROCESS_ROOT
                                        )
                                    "
                                >
                                    {{ assessment.riskSetting?.title || t('risks.main.na') }}
                                </p>
                            </div>
                        <div class="mb-6">
                                <label class="block text-sm text-neutral-600 mb-1">{{
                                    t('risks.assessment_detail.label_threshold')
                                }}</label>
                                <p class="text-lg" test-id="threshold-value">
                                    {{
                                        assessment.riskSetting?.operationThreshold != null
                                            ? assessment.riskSetting.operationThreshold
                                            : t('risks.main.na')
                                    }}
                                </p>
                        </div>
                        <div v-if="assessment.assessmentDate" class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_assessment_date')
                            }}</label>
                            <p class="text-lg" test-id="assessment-date-value">
                                <SiteDate
                                    :timestamp-ms="assessment.assessmentDate"
                                    :time-zone="assessmentSiteTimeZone"
                                />
                            </p>
                        </div>
                        <div v-if="assessment.nextReviewDate" class="mb-6">
                            <label class="block text-sm text-neutral-600 mb-1">{{
                                t('risks.assessment_detail.label_next_review')
                            }}</label>
                            <p class="text-lg" test-id="next-review-date-value">
                                <SiteDate
                                    :timestamp-ms="assessment.nextReviewDate"
                                    :time-zone="assessmentSiteTimeZone"
                                />
                            </p>
                        </div>
                    </div>
                    </div>

                    <section
                        id="associated-risks"
                        test-id="associated-risks-section"
                    >
                        <div class="flex justify-between items-center mb-6">
                            <h2 class="text-xl" test-id="associated-risks-title">
                                {{ t('risks.assessment_detail.section_associated_risks') }}
                            </h2>
                            <Can :subjects="['risks']" :actions="['create']">
                                <AppButton
                                    buttonStyle="primary"
                                    class="flex items-center gap-2"
                                    :href="addRiskHref"
                                    test-id="add-risk-button"
                                >
                                    <i class="fa-solid fa-plus"></i>
                                    {{ t('risks.assessment_detail.add_risk') }}
                                </AppButton>
                            </Can>
                        </div>
                        <div test-id="associated-risks-table">
                            <Table
                                :cols="columns"
                                :column-labels="riskColumnLabels"
                                :rows="riskRows"
                                :entities="risks"
                                :page="currentPage"
                                :total="totalRisks"
                                :per-page="perPage"
                                :total-pages="totalPages"
                                :on-next-page="handleNextPage"
                                :on-previous-page="handlePreviousPage"
                                :set-page="handleSetPage"
                                :entity-name="t('risks.assessment_detail.table_entity_risk')"
                                :on-success="fetchRisks"
                                :loading="riskLoading"
                                subject="risks"
                                :edit-path="
                                    (row) =>
                                        processId
                                            ? riskPaths.riskEdit(processId, id, row.id)
                                            : PROCESS_ROOT
                                "
                                :view-path="
                                    (row) =>
                                        processId
                                            ? riskPaths.riskView(processId, id, row.id)
                                            : PROCESS_ROOT
                                "
                                :handle-delete="handleDelete"
                            />
                        </div>
                    </section>

                    <SurveyInputsPanel v-if="assessment?.id" :assessment-id="assessment.id" />
                    <ClauseLinksPanel
                        v-if="assessment?.id"
                        record-type="risk_assessment"
                        :record-id="String(assessment.id)"
                        :can-edit="
                            canUpdateAssessment &&
                            authStore.hasPermissions({
                                subject: 'evidence_links',
                                actions: ['create', 'delete'],
                            })
                        "
                        test-id="assessment-clause-links"
                    />

                    <LegalRequirementsPanel
                        v-if="assessment?.id"
                        record-type="risk_assessment"
                        :record-id="String(assessment.id)"
                        :can-edit="
                            canUpdateAssessment &&
                            authStore.hasPermissions({
                                subject: 'legal_requirements',
                                actions: ['update'],
                            })
                        "
                        test-id="assessment-legal-requirements"
                    />
                </div>

                <ProcessLinksPanel
                    v-else-if="currentTab === 1"
                    test-id="assessment-issue-tab"
                    subject="risk_assessments"
                    :title="t('risks.assessment_detail.label_issue')"
                    :hint="t('risks.assessment_detail.issue_hint')"
                    :empty-text="t('risks.assessment_detail.links_empty_issue')"
                    :no-permission-text="t('risks.assessment_detail.issue_no_permission')"
                    :unlink-confirm="t('risks.assessment_detail.unlink_confirm')"
                    :items="issueItems"
                    :can-manage="canUpdateAssessment"
                    :can-add="canUpdateAssessment && issueItems.length === 0"
                    :can-read-options="canReadIssues"
                    :get-href="issueHref"
                    :display-name="defaultDisplayName"
                    @add="openLinkModal('issue')"
                    @unlink="() => unlinkItem('issue')"
                />

                <ProcessLinksPanel
                    v-else-if="currentTab === 2"
                    test-id="assessment-interested-party-tab"
                    subject="risk_assessments"
                    :title="t('risks.assessment_detail.label_interested_party')"
                    :hint="t('risks.assessment_detail.interested_party_hint')"
                    :empty-text="t('risks.assessment_detail.links_empty_interested_party')"
                    :no-permission-text="t('risks.assessment_detail.interested_party_no_permission')"
                    :unlink-confirm="t('risks.assessment_detail.unlink_confirm')"
                    :items="interestedPartyItems"
                    :can-manage="canUpdateAssessment"
                    :can-add="canUpdateAssessment && interestedPartyItems.length === 0"
                    :can-read-options="canReadInterestedParties"
                    :get-href="interestedPartyHref"
                    :display-name="defaultDisplayName"
                    @add="openLinkModal('interestedParty')"
                    @unlink="() => unlinkItem('interestedParty')"
                />

                <ProcessLinksPanel
                    v-else-if="currentTab === 3"
                    test-id="assessment-hazards-tab"
                    subject="risk_assessments"
                    :title="t('risks.assessment_detail.label_hazards')"
                    :empty-text="t('risks.assessment_detail.links_empty_hazards')"
                    :no-permission-text="t('risks.assessment_detail.hazards_no_permission')"
                    :unlink-confirm="t('risks.assessment_detail.unlink_confirm')"
                    :items="hazardItems"
                    :can-manage="canUpdateAssessment"
                    :can-read-options="canReadHazards"
                    :get-href="hazardHref"
                    :display-name="defaultDisplayName"
                    @add="openLinkModal('hazards')"
                    @unlink="(itemId) => unlinkItem('hazards', itemId)"
                />
            </div>
            <ConsultationPanel
                record-type="risk_assessment"
                :record-id="String(assessment.id)"
            />
        </template>
    </main>
</template>

<script setup lang="ts">
// @ts-nocheck
import { ref, onMounted, h, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { apiGet, apiPut } from '@/util/api'
import BreadCrums from '../breadCrums.vue'
import Table from '../Table.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import Spinner from '../Spinner.vue'
import Tabs from '../Tabs.vue'
import ProcessLinksPanel from '../processes/process-links-panel.vue'
import SurveyInputsPanel from '@/components/psychosocial-surveys/survey-inputs-panel.vue'
import ClauseLinksPanel from '../evidence/ClauseLinksPanel.vue'
import LegalRequirementsPanel from '../legal-register/LegalRequirementsPanel.vue'
import ProcessLinkModal, { type ProcessLinkOption } from '../processes/process-link-modal.vue'
import ConsultationPanel from '../consultation/ConsultationPanel.vue'
import { useRouter } from 'vue-router'
import type { Risk, RiskAssessment, RiskRangeSetting, RiskStatus } from '@/util/interfaces'
import { useDialog } from '@/stores/dialog'
import ConfirmDialog from '../ConfirmDialog.vue'
import { apiDelete } from '@/util/api'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getIssues, ISSUES_ERROR_I18N_PREFIX } from '@/components/issues/endpoints'
import {
    getInterestedParties,
    INTERESTED_PARTIES_ERROR_I18N_PREFIX
} from '@/components/interested-parties/endpoints'
import { getHazards, HAZARDS_ERROR_I18N_PREFIX } from '@/components/hazards/endpoints'
import { type ProcessLinkSummary } from '@/components/processes/endpoints'
import { PROCESS_ROOT, resolveProcessId } from '@/components/processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'
import { inheritedTeamNames } from './inherited-teams'
import SiteDate from '@/components/common/SiteDate.vue'
import { getSiteOptions } from '@/components/sites/endpoints'
import { getSite } from '@/components/sites/endpoints'

type LinkKind = 'issue' | 'interestedParty' | 'hazards'

const route = useRoute()
const authStore = useAuthStore()
const id = route.params.id
const processId = computed(() => resolveProcessId(route))
const router = useRouter()
const dialog = useDialog()
const toast = useToast()
const { t, te, locale } = useI18n()
const currentTab = ref(0)
const assessmentEditHref = computed(() =>
    processId.value ? riskPaths.assessmentEdit(processId.value, id, true) : PROCESS_ROOT
)
const addRiskHref = computed(() =>
    processId.value ? riskPaths.riskAdd(processId.value, id) : PROCESS_ROOT
)

const canUpdateAssessment = computed(() =>
    authStore.hasPermissions({ subject: 'risk_assessments', actions: ['update'] })
)
const canReadIssues = computed(() =>
    authStore.hasPermissions({ subject: 'issues', actions: ['read'] })
)
const canReadInterestedParties = computed(() =>
    authStore.hasPermissions({ subject: 'interested_parties', actions: ['read'] })
)
const canReadHazards = computed(() =>
    authStore.hasPermissions({ subject: 'hazards', actions: ['read'] })
)

const tabs = computed(() => [
    t('risks.assessment_detail.tab_overview'),
    t('risks.assessment_detail.tab_issue'),
    t('risks.assessment_detail.tab_interested_party'),
    t('risks.assessment_detail.tab_hazards')
])

const tabTestIds = [
    'assessment-overview-tab-button',
    'assessment-issue-tab-button',
    'assessment-interested-party-tab-button',
    'assessment-hazards-tab-button'
]

function siteLabel(assessmentValue: RiskAssessment | null | undefined) {
    if (!assessmentValue?.site) return t('risks.main.na')
    const name = assessmentValue.site.name
    const code = assessmentValue.site.code
    if (name && code) return `${name} (${code})`
    return name || code || assessmentValue.site.id
}

function formatRiskStatus(status: RiskStatus | string | undefined) {
    if (!status) return t('risks.risk_status.unknown')
    const key = `risks.risk_status.${status}`
    if (te(key)) return t(key)
    return String(status)
        .split('_')
        .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
}

function formatSourceType(sourceType: string | null | undefined) {
    if (!sourceType) return t('risks.main.na')
    const key = `risks.source_type.${sourceType}`
    if (te(key)) return t(key)
    return String(sourceType)
        .split('_')
        .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
}

const crumbs = computed(() => {
    void locale.value
    return riskCrumbs(t, processId.value, [
        {
            name: t('risks.assessment_detail.breadcrumb_assessment'),
            path: processId.value ? riskPaths.assessmentView(processId.value, id) : PROCESS_ROOT,
            icon: 'fa-solid fa-clipboard-list'
        }
    ])
})

const loading = ref(true)
const assessment = ref<RiskAssessment>()
const siteZoneById = ref<Record<string, string>>({})

const assessmentSiteTimeZone = computed(() => {
    const site = assessment.value?.site
    if (!site?.id) return null
    return site.timeZone || siteZoneById.value[site.id] || null
})
const risks = ref<Risk[]>([])
const riskLoading = ref(true)

const issueItems = computed<ProcessLinkSummary[]>(() =>
    assessment.value?.issue
        ? [{ id: assessment.value.issue.id, name: assessment.value.issue.name }]
        : []
)
const interestedPartyItems = computed<ProcessLinkSummary[]>(() =>
    assessment.value?.interestedParty
        ? [
              {
                  id: assessment.value.interestedParty.id,
                  name: assessment.value.interestedParty.name
              }
          ]
        : []
)
const hazardItems = computed<ProcessLinkSummary[]>(() =>
    (assessment.value?.hazardLinks || [])
        .map((link) => link.hazard)
        .filter((hazard): hazard is { id: string; name: string } => !!hazard?.id)
        .map((hazard) => ({ id: hazard.id, name: hazard.name }))
)

const defaultDisplayName = (item: ProcessLinkSummary) => item.name || String(item.id)
const issueHref = (item: ProcessLinkSummary) => `/context-of-organization/issues/${item.id}`
const interestedPartyHref = (item: ProcessLinkSummary) =>
    `/context-of-organization/interested-parties/${item.id}`
const hazardHref = (item: ProcessLinkSummary) => `/context-of-organization/hazards/${item.id}`

const linkedIdsFor = (kind: LinkKind): Array<string | number> => {
    if (kind === 'issue') return issueItems.value.map((item) => item.id)
    if (kind === 'interestedParty') return interestedPartyItems.value.map((item) => item.id)
    return hazardItems.value.map((item) => item.id)
}

const linkErrorPrefix = (kind: LinkKind) => {
    if (kind === 'issue') return ISSUES_ERROR_I18N_PREFIX
    if (kind === 'interestedParty') return INTERESTED_PARTIES_ERROR_I18N_PREFIX
    return HAZARDS_ERROR_I18N_PREFIX
}

const buildAssessmentPayload = (overrides: Record<string, unknown> = {}) => {
    const current = assessment.value
    if (!current) return overrides
    return {
        name: current.name,
        activity: { id: current.activity.id },
        assessmentDate: current.assessmentDate,
        riskSetting: { id: current.riskSetting.id },
        riskType: current.riskType?.id ? { id: current.riskType.id } : null,
        siteId: current.siteId ?? null,
        processId: current.process?.id || processId.value,
        ...overrides
    }
}

const saveLinks = async (kind: LinkKind, ids: Array<string | number>) => {
    const payload =
        kind === 'issue'
            ? buildAssessmentPayload({ issueId: ids[0] ? String(ids[0]) : null })
            : kind === 'interestedParty'
              ? buildAssessmentPayload({
                    interestedPartyId: ids[0] ? String(ids[0]) : null
                })
              : buildAssessmentPayload({ hazardIds: ids.map((itemId) => String(itemId)) })
    await apiPut(`/risks/assessments/${id}`, payload, authStore)
    await fetchAssessment(false)
}

const loadIssueOptions = async (): Promise<ProcessLinkOption[]> => {
    const issues = await getIssues(authStore)
    return (issues?.data || []).map((issue: { id: string; name: string }) => ({
        id: issue.id,
        name: issue.name
    }))
}

const loadInterestedPartyOptions = async (): Promise<ProcessLinkOption[]> => {
    const response = await getInterestedParties(authStore, { page: 1, perPage: 100 })
    return (response.data || []).map((party) => ({ id: party.id, name: party.name }))
}

const loadHazardOptions = async (): Promise<ProcessLinkOption[]> => {
    const response = await getHazards(authStore, { page: 1, perPage: 100 })
    return (response.data || []).map((hazard) => ({ id: hazard.id, name: hazard.name }))
}

const openLinkModal = (kind: LinkKind) => {
    const config: Record<
        LinkKind,
        {
            title: string
            label: string
            placeholder: string
            hint?: string
            loadOptions: () => Promise<ProcessLinkOption[]>
            addHref?: string
            addText?: string
            addTestId?: string
            reloadTestId?: string
        }
    > = {
        issue: {
            title: t('risks.assessment_detail.link_modal_title_issue'),
            label: t('risks.assessment_detail.label_issue'),
            placeholder: t('risks.assessment_form.placeholder_issue'),
            hint: t('risks.assessment_detail.issue_hint'),
            loadOptions: loadIssueOptions,
            addHref: '/context-of-organization/issues/add',
            addText: t('risks.assessment_form.add_issue'),
            addTestId: 'assessment-add-issue-button',
            reloadTestId: 'assessment-reload-issues-button'
        },
        interestedParty: {
            title: t('risks.assessment_detail.link_modal_title_interested_party'),
            label: t('risks.assessment_detail.label_interested_party'),
            placeholder: t('risks.assessment_form.placeholder_interested_party'),
            hint: t('risks.assessment_detail.interested_party_hint'),
            loadOptions: loadInterestedPartyOptions
        },
        hazards: {
            title: t('risks.assessment_detail.link_modal_title_hazards'),
            label: t('risks.assessment_detail.label_hazards'),
            placeholder: t('risks.assessment_form.placeholder_hazards'),
            loadOptions: loadHazardOptions
        }
    }

    const modal = config[kind]
    dialog.openDialog(ProcessLinkModal, {
        ...modal,
        linkedIds: linkedIdsFor(kind),
        onCancel: () => dialog.closeDialog(),
        onSave: async (ids: Array<string | number>) => {
            try {
                const nextIds =
                    kind === 'issue' || kind === 'interestedParty'
                        ? [ids[0]]
                        : [...linkedIdsFor(kind), ...ids]
                await saveLinks(kind, nextIds)
                toast.showToast(
                    t('common.success'),
                    t('risks.assessment_detail.toast_linked'),
                    'success'
                )
                dialog.closeDialog()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, linkErrorPrefix(kind)) ||
                        formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                        t('risks.assessment_detail.toast_link_failed'),
                    'error'
                )
            }
        }
    })
}

const unlinkItem = async (kind: LinkKind, itemId?: string | number) => {
    try {
        const nextIds =
            kind === 'issue' || kind === 'interestedParty'
                ? []
                : linkedIdsFor(kind).filter((linkedId) => String(linkedId) !== String(itemId))
        await saveLinks(kind, nextIds)
        toast.showToast(t('common.success'), t('risks.assessment_detail.toast_unlinked'), 'success')
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, linkErrorPrefix(kind)) ||
                formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                t('risks.assessment_detail.toast_unlink_failed'),
            'error'
        )
    }
}

// Pagination state
const currentPage = ref(1)
const totalRisks = ref(0)
const perPage = ref(5)
const totalPages = ref(1)

const columns = ['Risk', 'Created By', 'Causes', 'Effects', 'Current risk', 'Residual risk', 'Source', 'Status']

const riskColumnLabels = computed(() => {
    void locale.value
    return {
        Risk: t('risks.assessment_detail.col_risk'),
        'Created By': t('risks.assessment_detail.col_created_by'),
        Causes: t('risks.assessment_detail.col_causes'),
        Effects: t('risks.assessment_detail.col_effects'),
        'Current risk': t('risks.assessment_detail.col_current_rpn'),
        'Residual risk': t('risks.assessment_detail.col_post_rpn'),
        Source: t('risks.assessment_detail.col_source'),
        Status: t('risks.assessment_detail.col_status')
    }
})

const mapRiskRows = (riskList: any[]) => {
    const na = t('risks.main.na')
    return riskList.map((risk: Risk) => ({
        id: risk.id,
        Risk: risk.name,
        'Created By': risk.createdBy?.fname + ' ' + risk.createdBy?.lname,
        Causes: risk.causes.join('\n'),
        Effects: risk.effects.join('\n'),
        'Current risk': (() => {
            const current = risk.currentRpn ?? risk.initialRpn
            const score = current?.score
            return score
                ? h(
                      'span',
                      {
                          class: 'flex flex-row items-center gap-2'
                      },
                      [
                          h('i', {
                              class: 'fa-solid fa-circle text-sm',
                              style: {
                                  color: assessment?.value?.riskSetting?.riskRanges.find(
                                      (range: RiskRangeSetting) =>
                                          range.min <= score && range.max >= score
                                  )?.range.color
                              }
                          }),
                          `${score} ${
                              assessment?.value?.riskSetting?.riskRanges.find(
                                  (range: RiskRangeSetting) =>
                                      range.min <= score && range.max >= score
                              )?.range.title
                          }`
                      ]
                  )
                : na
        })(),
        'Residual risk': risk.residualRpn?.score
            ? h(
                  'span',
                  {
                      class: 'flex flex-row items-center gap-2'
                  },
                  [
                      h('i', {
                          class: 'fa-solid fa-circle text-sm',
                          style: {
                              color: assessment?.value?.riskSetting?.riskRanges.find(
                                  (range: RiskRangeSetting) =>
                                      range.min <= risk.residualRpn?.score &&
                                      range.max >= risk.residualRpn?.score
                              )?.range.color
                          }
                      }),
                      `${risk.residualRpn?.score} ${
                          assessment?.value?.riskSetting?.riskRanges.find(
                              (range: RiskRangeSetting) =>
                                  range.min <= risk.residualRpn?.score &&
                                  range.max >= risk.residualRpn?.score
                          )?.range.title
                      }`
                  ]
              )
            : na,
        Source: formatSourceType(risk.sourceType),
        Status: formatRiskStatus(risk.status)
    }))
}

const riskRows = computed(() => {
    void locale.value
    return mapRiskRows(risks.value)
})

const resolveSiteTimeZone = async (assessmentValue: RiskAssessment) => {
    const siteId = assessmentValue.site?.id || assessmentValue.siteId
    if (!siteId || siteZoneById.value[siteId]) return
    try {
        const site = await getSite(siteId, authStore)
        siteZoneById.value = { ...siteZoneById.value, [siteId]: site.timeZone }
    } catch {
        const options = await getSiteOptions(authStore).catch(() => [])
        const map = Object.fromEntries(
            (options || []).map((s) => [s.id, 'America/Toronto'])
        )
        siteZoneById.value = { ...siteZoneById.value, ...map }
    }
}

const fetchAssessment = async (showLoading = true) => {
    if (showLoading) loading.value = true
    try {
        const response = await apiGet<any>(`/risks/assessments/${id}`, authStore)
        assessment.value = response
        if (response?.site?.id || response?.siteId) {
            await resolveSiteTimeZone(response)
        }
        if (showLoading) fetchRisks()
    } catch (error) {
        console.error('Error fetching assessment:', error)
    } finally {
        if (showLoading) loading.value = false
    }
}
const fetchRisks = async () => {
    riskLoading.value = true
    try {
        const params = new URLSearchParams({
            page: currentPage.value.toString(),
            perPage: perPage.value.toString()
        })
        const response = await apiGet<any>(`/risks/assessments/${id}/risks?${params}`, authStore)

        // Handle paginated response
        if (response.data) {
            risks.value = response.data
            totalRisks.value = response.totalCount
            totalPages.value = Math.ceil(response.totalCount / perPage.value)
        } else {
            // Fallback for non-paginated response
            risks.value = response
            totalRisks.value = response.length
            totalPages.value = 1
        }

    } catch (error) {
        console.error('Error fetching risk:', error)
    } finally {
        riskLoading.value = false
    }
}

// Pagination handlers
const handleNextPage = () => {
    if (currentPage.value < totalPages.value) {
        currentPage.value++
        fetchRisks()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
        fetchRisks()
    }
}

const handleSetPage = (page: number) => {
    if (page !== currentPage.value) {
        currentPage.value = page
        fetchRisks()
    }
}

const handleDelete = (risk: any) => {
    dialog.openDialog(ConfirmDialog, {
        message: t('risks.assessment_detail.delete_confirm', { name: risk.name }),
        onConfirm: async () => {
            try {
                await apiDelete(`/risks/assessments/${id}/risks/${risk.id}`, authStore)
                toast.showToast(t('common.success'), t('risks.assessment_detail.toast_deleted'), 'success')
                await fetchRisks()
            } catch (error: any) {
                console.error('Error deleting risk:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                        t('risks.assessment_detail.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialog.closeDialog()
            }
        },
        onCancel: dialog.closeDialog
    })
}

onMounted(() => {
    fetchAssessment()
})
</script>
