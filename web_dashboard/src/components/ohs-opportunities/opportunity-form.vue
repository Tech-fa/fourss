<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="p-4 sm:p-6 lg:p-8">
            <form
                name="ohsOpportunityForm"
                class="max-w-3xl mx-auto bg-white rounded-lg shadow-sm p-6 space-y-6"
                @submit.prevent="submit"
            >
                <h2 class="text-lg">
                    {{
                        isEdit
                            ? t('ohsOpportunities.form.title_edit')
                            : t('ohsOpportunities.form.title_new')
                    }}
                </h2>

                <span v-if="TEAMS_FEATURE_ENABLED" class="block space-y-2">
                    <label class="block text-sm font-medium text-neutral-700" for="opp-team">
                        {{ t('ohsOpportunities.form.team') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <SearcheableSelect
                        id="opp-team"
                        v-model="selectedTeam"
                        :values="teams"
                        :display="(team?: { id: number; name: string }) => team?.name || ''"
                        :placeholder="t('ohsOpportunities.form.team_placeholder')"
                        test-id="opp-team-select"
                    />
                </span>

                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700" for="opp-title">
                        {{ t('ohsOpportunities.form.title') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <AppInput
                        id="opp-title"
                        v-model="title"
                        name="title"
                        :placeholder="t('ohsOpportunities.form.title')"
                        test-id="opp-title-input"
                    />
                </div>

                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700" for="opp-description">
                        {{ t('ohsOpportunities.form.description') }}
                    </label>
                    <textarea
                        id="opp-description"
                        v-model="description"
                        name="description"
                        rows="4"
                        class="w-full border rounded-md p-2 text-sm"
                        test-id="opp-description-textarea"
                    />
                </div>

                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700" for="opp-benefit">
                        {{ t('ohsOpportunities.form.benefit') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <textarea
                        id="opp-benefit"
                        v-model="benefit"
                        name="benefit"
                        rows="3"
                        class="w-full border rounded-md p-2 text-sm"
                        test-id="opp-benefit-textarea"
                    />
                </div>

                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('ohsOpportunities.form.benefit_level') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <Select2
                        v-model="selectedBenefitLevel"
                        :values="benefitLevelOptions"
                        :display="(o?: BenefitOption) => o?.label || ''"
                        :placeholder="t('ohsOpportunities.form.benefit_level')"
                        test-id="opp-benefit-level-select"
                    />
                </div>

                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('ohsOpportunities.form.owner') }}
                        <span class="text-red-700">*</span>
                    </label>
                    <SearcheableSelect
                        v-model="selectedOwner"
                        :values="users"
                        :display="displayUser"
                        :placeholder="t('ohsOpportunities.form.owner_placeholder')"
                        test-id="opp-owner-select"
                    />
                </div>

                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('ohsOpportunities.form.risk_assessment') }}
                    </label>
                    <SearcheableApiSelect2
                        v-model="selectedRiskAssessment"
                        :results="riskAssessmentResults"
                        :display="(r: RiskAssessmentRow) => r.name"
                        :changeQuery="onRiskAssessmentQuery"
                        :placeholder="t('ohsOpportunities.form.risk_assessment_placeholder')"
                        test-id="opp-risk-assessment-select"
                    />
                </div>

                <div class="space-y-2">
                    <label class="block text-sm font-medium text-neutral-700" for="opp-target-date">
                        {{ t('ohsOpportunities.form.target_date') }}
                    </label>
                    <AppInput
                        id="opp-target-date"
                        v-model="targetDate"
                        name="targetDate"
                        type="date"
                        test-id="opp-target-date-input"
                    />
                </div>

                <AppButton button-style="primary" type="submit" test-id="opp-save-button">
                    {{ t('common.save') }}
                </AppButton>
            </form>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import AppButton from '@/components/AppButton.vue'
import AppInput from '@/components/AppInput.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableSelect from '@/components/SearcheableSelect.vue'
import SearcheableApiSelect2 from '@/components/SearcheableApiSelect2.vue'
import { TEAMS_FEATURE_ENABLED } from '@/util/teams-feature'
import { getOrgUnits, getUsersWithPermissions } from '@/components/common/endpoints'
import { getRiskAssessments } from '@/components/risks/endpoints'
import type { User } from '@/util/interfaces'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    createOhsOpportunity,
    getOhsOpportunity,
    OhsOpportunityBenefitLevel,
    OHS_OPPORTUNITY_ERROR_I18N_PREFIX,
    updateOhsOpportunity,
} from './endpoints'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const isEdit = computed(() => Boolean(route.params.id) && route.path.endsWith('/edit'))
const opportunityId = computed(() => route.params.id as string | undefined)

const title = ref('')
const description = ref('')
const benefit = ref('')
const targetDate = ref('')
const teams = ref<{ id: number; name: string }[]>([])
const users = ref<User[]>([])
const riskAssessmentResults = ref<RiskAssessmentRow[]>([])
const selectedTeam = ref<{ id: number; name: string } | null>(null)
const selectedOwner = ref<User | null>(null)
const selectedRiskAssessment = ref<RiskAssessmentRow | null>(null)
type RiskAssessmentRow = { id: string; name: string }
type BenefitOption = { value: OhsOpportunityBenefitLevel; label: string }
const selectedBenefitLevel = ref<BenefitOption | null>(null)

const benefitLevelOptions = computed(() =>
    Object.values(OhsOpportunityBenefitLevel).map((value) => ({
        value,
        label: t(`ohsOpportunities.benefit_levels.${value}`),
    }))
)

const crumbs = computed(() => [
    {
        name: t('ohsOpportunities.list.breadcrumb'),
        path: '/plan/ohs-opportunities',
        icon: 'fa-solid fa-lightbulb',
    },
    {
        name: isEdit.value
            ? t('ohsOpportunities.form.title_edit')
            : t('ohsOpportunities.form.title_new'),
        path: '',
        icon: '',
    },
])

const displayUser = (u?: User | null) =>
    u ? `${u.fname || ''} ${u.lname || ''}`.trim() || u.email || '' : ''

async function onRiskAssessmentQuery(query: string) {
    const teamId = selectedTeam.value?.id
    const res = await getRiskAssessments(authStore, {
        page: 1,
        perPage: 20,
        search: query || undefined,
        team: teamId ? String(teamId) : undefined,
    })
    riskAssessmentResults.value = (res.data ?? []).map((r) => ({
        id: String(r.id),
        name: r.name,
    }))
}

function dateToMs(value: string): number | undefined {
    if (!value) return undefined
    return new Date(value).getTime()
}

async function submit() {
    if (!title.value.trim() || !benefit.value.trim() || !selectedOwner.value || !selectedBenefitLevel.value) {
        toast.showToast(t('common.error'), t('ohsOpportunities.form.validation_required'), 'error')
        return
    }
    const teamId =
        selectedTeam.value?.id ?? authStore.state.userDetails.teams?.[0]?.id
    if (!teamId) {
        toast.showToast(t('common.error'), t('ohsOpportunities.form.team_required'), 'error')
        return
    }
    const payload = {
        title: title.value.trim(),
        description: description.value.trim() || undefined,
        benefit: benefit.value.trim(),
        benefitLevel: selectedBenefitLevel.value.value,
        ownerId: selectedOwner.value.id,
        teamId,
        riskAssessmentId: selectedRiskAssessment.value?.id,
        targetDate: dateToMs(targetDate.value),
    }
    try {
        if (isEdit.value && opportunityId.value) {
            await updateOhsOpportunity(authStore, opportunityId.value, payload)
            router.push(`/plan/ohs-opportunities/${opportunityId.value}`)
        } else {
            const created = await createOhsOpportunity(authStore, payload)
            router.push(`/plan/ohs-opportunities/${created.id}`)
        }
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, OHS_OPPORTUNITY_ERROR_I18N_PREFIX) ||
                t('ohsOpportunities.form.validation_required'),
            'error'
        )
    }
}

onMounted(async () => {
    if (TEAMS_FEATURE_ENABLED) {
        teams.value = await getOrgUnits('ohs_opportunities', authStore)
    }
    users.value = await getUsersWithPermissions('ohs_opportunities', authStore)
    await onRiskAssessmentQuery('')
    if (!isEdit.value || !opportunityId.value) return
    const opp = await getOhsOpportunity(authStore, opportunityId.value)
    title.value = opp.title
    description.value = opp.description || ''
    benefit.value = opp.benefit
    selectedBenefitLevel.value = benefitLevelOptions.value.find(
        (o) => o.value === opp.benefitLevel
    ) ?? null
    selectedOwner.value =
        users.value.find((u) => u.id === opp.ownerId) ||
        (opp.owner
            ? ({
                  id: opp.owner.id,
                  fname: opp.owner.fname,
                  lname: opp.owner.lname,
                  email: '',
              } as User)
            : null)
    selectedTeam.value =
        teams.value.find((t) => t.id === opp.teamId) ?? {
            id: opp.teamId,
            name: String(opp.teamId),
        }
    if (opp.riskAssessmentId) {
        selectedRiskAssessment.value = { id: opp.riskAssessmentId, name: opp.riskAssessmentId }
    }
    if (opp.targetDate) {
        targetDate.value = new Date(opp.targetDate).toISOString().slice(0, 10)
    }
})
</script>