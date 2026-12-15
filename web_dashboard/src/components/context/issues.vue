<template>
    <div id="context-issues-main" class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <div class="flex items-center gap-4">
                <Can subject="issues" :actions="['create']">
                    <IconTooltipButton
                        buttonStyle="secondary"
                        class="flex items-center gap-2"
                        href="/context-of-organization/issues/add"
                        test-id="add-context-issue-button"
                        :text="t('context.issues.add_button')"
                        iconClass="fa-solid fa-plus"
                    />
                </Can>
                <Can subject="issues" :actions="['read']">
                    <ExportButton
                        endpoint="context/issues/export"
                        :formats="['xlsx']"
                        filename-base="context-issues"
                        :filter-params="exportFilters"
                        test-id="context-issues-export-button"
                    />
                </Can>
            </div>
        </BreadCrums>

        <main class="pt-6 sm:px-2 2xl:px-8 space-y-4">
            <div
                v-if="!hasClimateDetermination"
                class="rounded-md border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                test-id="climate-determination-warning"
            >
                <p class="text-sm text-amber-900">
                    <span class="font-medium">{{ t('context.issues.climate_warning_label') }}</span>
                    {{ t('context.issues.climate_warning') }}
                </p>
                <Can subject="issues" :actions="['create']">
                    <AppButton
                        buttonStyle="primary"
                        href="/context-of-organization/issues/add?kind=climate_change_determination"
                        test-id="climate-determination-create"
                    >
                        {{ t('context.issues.climate_create_button') }}
                    </AppButton>
                </Can>
            </div>

            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="issues"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('context.issues.search_placeholder')"
                :on-search="onSearch"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
                :onSuccess="fetchIssues"
                :entityName="t('context.issues.entity_name')"
                subject="issues"
                :handleDelete="handleDelete"
                :onEdit="handleEdit"
            >
                <template #extra-search>
                    <span v-if="TEAMS_FEATURE_ENABLED" style="min-width: 200px">
                        <Select2
                            v-model="selectedTeam"
                            :values="teamOptions"
                            :display="displayTeamOption"
                            :placeholder="t('context.issues.team_filter_placeholder')"
                            test-id="issues-team-filter"
                        />
                    </span>
                    <span style="min-width: 200px">
                        <Select2
                            v-model="selectedKind"
                            :values="kindOptions"
                            :display="(o?: KindOption) => o?.name || ''"
                            :placeholder="t('context.issues.kind_filter_placeholder')"
                            test-id="issues-kind-filter"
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
import Table from '@/components/Table.vue'
import Can from '@/components/Can.vue'
import Select2 from '@/components/Select2.vue'
import AppButton from '@/components/AppButton.vue'
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import ExportButton from '@/components/common/ExportButton.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import { getOrgUnits } from '@/components/common/endpoints'
import type { OrganizationUnit } from '@/util/interfaces'
import { TEAMS_FEATURE_ENABLED } from '@/util/teams-feature'
import {
    ContextIssueKind,
    deleteContextIssue,
    getContextIssues,
    ISSUES_ERROR_I18N_PREFIX,
    type ContextIssue,
} from './endpoints'

type TeamFilterOption = OrganizationUnit | { id: string; name?: string }
type KindOption = { id: string; name: string }

const { t, locale } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const issues = ref<ContextIssue[]>([])
const loading = ref(true)
const searchLoading = ref(false)
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const searchTimeout = ref<ReturnType<typeof setTimeout>>()
const hasClimateDetermination = ref(true)
const teamOptions = ref<TeamFilterOption[]>([])
const selectedTeam = ref<TeamFilterOption | null>(null)
const kindOptions = ref<KindOption[]>([])
const selectedKind = ref<KindOption | null>(null)

const exportFilters = computed(() => ({
    search: searchQuery.value || undefined,
    teamId:
        selectedTeam.value?.id !== undefined && selectedTeam.value.id !== ''
            ? Number(selectedTeam.value.id)
            : undefined,
    kind: (selectedKind.value?.id as ContextIssueKind) || undefined,
}))

const columns = ['Title', 'Kind', 'Owner', 'ReviewDate', 'Status']

const columnLabels = computed(() => {
    void locale.value
    return {
        Title: t('common.Name'),
        Kind: t('context.issues.col_kind'),
        Owner: t('context.issues.col_owner'),
        ReviewDate: t('context.issues.col_review_date'),
        Status: t('context.issues.col_status'),
    }
})

const crumbs = computed(() => [
    {
        name: t('nav.contextOfOrganization'),
        path: '/context-of-organization/issues',
        icon: 'fa-solid fa-list',
    },
    { name: t('context.issues.breadcrumb'), path: '', icon: '' },
])

const displayTeamOption = (val?: TeamFilterOption | null) => {
    if (!val) return ''
    if (String(val.id) === '') return val.name || t('context.issues.all_teams')
    return val.name || ''
}

const formatOwner = (issue: ContextIssue) => {
    if (!issue.owner) return '—'
    return `${issue.owner.fname || ''} ${issue.owner.lname || ''}`.trim() || '—'
}

const formatReviewDate = (ms: number) => {
    if (!ms) return '—'
    return new Date(ms).toLocaleDateString()
}

const tableRows = computed(() => {
    void locale.value
    return issues.value.map((issue) => ({
        id: issue.id,
        Title: issue.title,
        Kind: t(`context.issues.kinds.${issue.kind}`),
        Owner: formatOwner(issue),
        ReviewDate: formatReviewDate(issue.reviewDate),
        Status: t(`context.issues.statuses.${issue.status}`),
    }))
})

const syncFilterLabels = () => {
    if (teamOptions.value.length) {
        teamOptions.value[0] = { id: '', name: t('context.issues.all_teams') }
    }
    if (kindOptions.value.length) {
        kindOptions.value[0] = { id: '', name: t('context.issues.all_kinds') }
    }
    kindOptions.value = [
        { id: '', name: t('context.issues.all_kinds') },
        { id: ContextIssueKind.ISSUE, name: t(`context.issues.kinds.${ContextIssueKind.ISSUE}`) },
        {
            id: ContextIssueKind.CLIMATE_CHANGE_DETERMINATION,
            name: t(`context.issues.kinds.${ContextIssueKind.CLIMATE_CHANGE_DETERMINATION}`),
        },
    ]
}

const refreshClimateFlag = async () => {
    const climate = await getContextIssues(authStore, {
        page: 1,
        perPage: 1,
        kind: ContextIssueKind.CLIMATE_CHANGE_DETERMINATION,
    })
    hasClimateDetermination.value = (climate.totalCount || 0) > 0
}

const fetchIssues = async () => {
    loading.value = true
    try {
        const teamId = selectedTeam.value?.id
        const response = await getContextIssues(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined,
            teamId:
                teamId !== undefined && teamId !== '' ? Number(teamId) : undefined,
            kind: (selectedKind.value?.id as ContextIssueKind) || undefined,
        })
        issues.value = response.data || []
        totalItems.value = response.totalCount || 0
        perPage.value = response.perPage || perPage.value
        currentPage.value = response.currentPage || currentPage.value
        totalPages.value = Math.ceil(totalItems.value / perPage.value) || 1
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, ISSUES_ERROR_I18N_PREFIX) ||
                t('context.issues.toast_fetch_failed'),
            'error'
        )
        issues.value = []
    } finally {
        loading.value = false
    }
}

const onSearch = (value: string) => {
    if (searchTimeout.value) clearTimeout(searchTimeout.value)
    searchLoading.value = true
    searchTimeout.value = setTimeout(() => {
        searchQuery.value = value
        currentPage.value = 1
        searchLoading.value = false
        fetchIssues()
    }, 300)
}

const handleEdit = (issue: ContextIssue) => {
    router.push(`/context-of-organization/issues/${issue.id}/edit`)
}

const handleDelete = (issue: ContextIssue) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('context.issues.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteContextIssue(issue.id, authStore)
                toast.showToast(t('common.success'), t('context.issues.toast_deleted'), 'success')
                await refreshClimateFlag()
                await fetchIssues()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, ISSUES_ERROR_I18N_PREFIX) ||
                        t('context.issues.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialogStore.closeDialog()
            }
        },
        onCancel: dialogStore.closeDialog,
    })
}

const handleNextPage = () => {
    if (currentPage.value < totalPages.value) {
        currentPage.value++
        fetchIssues()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
        fetchIssues()
    }
}

const handleSetPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
        fetchIssues()
    }
}

watch([selectedTeam, selectedKind], () => {
    currentPage.value = 1
    fetchIssues()
})

watch(locale, syncFilterLabels)

onMounted(async () => {
    syncFilterLabels()
    const units = await getOrgUnits('issues', authStore).catch(() => [])
    teamOptions.value = [{ id: '', name: t('context.issues.all_teams') }, ...(units || [])]
    selectedTeam.value = teamOptions.value[0]
    selectedKind.value = kindOptions.value[0]
    await refreshClimateFlag()
    await fetchIssues()
})
</script>