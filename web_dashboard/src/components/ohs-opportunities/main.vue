<template>
    <div id="ohs-opportunities-main" class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <Can subject="ohs_opportunities" :actions="['create']">
                <IconTooltipButton
                    buttonStyle="secondary"
                    href="/plan/ohs-opportunities/new"
                    test-id="add-ohs-opportunity-button"
                    :text="t('ohsOpportunities.list.add_button')"
                    iconClass="fa-solid fa-plus"
                />
            </Can>
        </BreadCrums>
        <main class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="opportunities"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('ohsOpportunities.list.search_placeholder')"
                :on-search="onSearch"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
                :onSuccess="fetchList"
                :entityName="t('ohsOpportunities.list.entity_name')"
                subject="ohs_opportunities"
                :handleDelete="handleDelete"
                :onEdit="handleEdit"
            >
                <template #extra-search>
                    <span v-if="TEAMS_FEATURE_ENABLED" style="min-width: 180px">
                        <Select2
                            v-model="selectedTeam"
                            :values="teamOptions"
                            :display="displayTeamOption"
                            :placeholder="t('ohsOpportunities.list.team_filter')"
                            test-id="opp-team-filter"
                        />
                    </span>
                    <span style="min-width: 160px">
                        <Select2
                            v-model="selectedStatus"
                            :values="statusOptions"
                            :display="(o?: StatusOption) => o?.label || ''"
                            :placeholder="t('ohsOpportunities.list.status_filter')"
                            test-id="opp-status-filter"
                        />
                    </span>
                    <span style="min-width: 160px">
                        <Select2
                            v-model="selectedBenefitLevel"
                            :values="benefitLevelOptions"
                            :display="(o?: BenefitOption) => o?.label || ''"
                            :placeholder="t('ohsOpportunities.list.benefit_filter')"
                            test-id="opp-benefit-filter"
                        />
                    </span>
                </template>
            </Table>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import Select2 from '@/components/Select2.vue'
import Table from '@/components/Table.vue'
import { TEAMS_FEATURE_ENABLED } from '@/util/teams-feature'
import { getOrgUnits } from '@/components/common/endpoints'
import { useAuthStore } from '@/stores/auth'
import {
    deleteOhsOpportunity,
    listOhsOpportunities,
    OhsOpportunityBenefitLevel,
    OhsOpportunityStatus,
    type OhsOpportunity,
} from './endpoints'

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()

const opportunities = ref<OhsOpportunity[]>([])
const loading = ref(true)
const searchLoading = ref(false)
const search = ref('')
const currentPage = ref(1)
const perPage = ref(20)
const totalItems = ref(0)
const teamOptions = ref<{ id: number; name: string }[]>([])
const selectedTeam = ref<{ id: number; name: string } | undefined>()
const selectedStatus = ref<StatusOption | undefined>()
const selectedBenefitLevel = ref<BenefitOption | undefined>()

type StatusOption = { value: OhsOpportunityStatus | ''; label: string }
type BenefitOption = { value: OhsOpportunityBenefitLevel | ''; label: string }

const statusOptions = computed<StatusOption[]>(() => [
    { value: '', label: t('ohsOpportunities.list.all_statuses') },
    ...Object.values(OhsOpportunityStatus).map((value) => ({
        value,
        label: t(`ohsOpportunities.statuses.${value}`),
    })),
])

const benefitLevelOptions = computed<BenefitOption[]>(() => [
    { value: '', label: t('ohsOpportunities.list.all_benefits') },
    ...Object.values(OhsOpportunityBenefitLevel).map((value) => ({
        value,
        label: t(`ohsOpportunities.benefit_levels.${value}`),
    })),
])

const crumbs = computed(() => [
    {
        name: t('ohsOpportunities.list.breadcrumb'),
        path: '/plan/ohs-opportunities',
        icon: 'fa-solid fa-lightbulb',
    },
])

const columns = ['title', 'benefitLevel', 'owner', 'status', 'targetDate']
const columnLabels = computed(() => ({
    title: t('ohsOpportunities.list.col_title'),
    benefitLevel: t('ohsOpportunities.list.col_benefit_level'),
    owner: t('ohsOpportunities.list.col_owner'),
    status: t('ohsOpportunities.list.col_status'),
    targetDate: t('ohsOpportunities.list.col_target_date'),
}))

const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / perPage.value)))

const tableRows = computed(() =>
    opportunities.value.map((o) => ({
        id: o.id,
        title: o.title,
        benefitLevel: t(`ohsOpportunities.benefit_levels.${o.benefitLevel}`),
        owner: o.owner
            ? `${o.owner.fname || ''} ${o.owner.lname || ''}`.trim() || '—'
            : '—',
        status: t(`ohsOpportunities.statuses.${o.status}`),
        targetDate: o.targetDate
            ? new Date(o.targetDate).toLocaleDateString()
            : '—',
        href: `/plan/ohs-opportunities/${o.id}`,
    }))
)

const displayTeamOption = (team?: { id: number; name: string }) => team?.name || ''

async function fetchList() {
    loading.value = true
    try {
        const response = await listOhsOpportunities(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: search.value || undefined,
            teamId: selectedTeam.value?.id,
            status: selectedStatus.value?.value || undefined,
            benefitLevel: selectedBenefitLevel.value?.value || undefined,
        })
        opportunities.value = response.data
        totalItems.value = response.totalCount
        currentPage.value = response.currentPage
    } finally {
        loading.value = false
        searchLoading.value = false
    }
}

function onSearch(term: string) {
    search.value = term
    searchLoading.value = true
    currentPage.value = 1
    fetchList()
}

function handleNextPage() {
    currentPage.value += 1
    fetchList()
}

function handlePreviousPage() {
    currentPage.value = Math.max(1, currentPage.value - 1)
    fetchList()
}

function handleSetPage(page: number) {
    currentPage.value = page
    fetchList()
}

function handleEdit(row: { id: string }) {
    router.push(`/plan/ohs-opportunities/${row.id}/edit`)
}

async function handleDelete(id: string) {
    await deleteOhsOpportunity(authStore, id)
}

watch([selectedTeam, selectedStatus, selectedBenefitLevel], () => {
    currentPage.value = 1
    fetchList()
})

onMounted(async () => {
    if (TEAMS_FEATURE_ENABLED) {
        teamOptions.value = await getOrgUnits('ohs_opportunities', authStore)
    }
    await fetchList()
})
</script>