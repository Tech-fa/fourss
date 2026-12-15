<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <div class="flex gap-4">
                <Can subject="interested_parties" :actions="['create']">
                    <IconTooltipButton
                        buttonStyle="secondary"
                        href="/context-of-organization/interested-parties/add"
                        test-id="add-interested-party-button"
                        :text="t('context.parties.add_button')"
                        iconClass="fa-solid fa-plus"
                    />
                </Can>
                <Can subject="interested_parties" :actions="['read']">
                    <ExportButton
                        endpoint="context/interested-parties/export"
                        :formats="['xlsx']"
                        filename-base="interested-parties"
                        :filter-params="exportFilters"
                        test-id="interested-parties-export-button"
                    />
                </Can>
            </div>
        </BreadCrums>

        <main class="pt-6 sm:px-2 2xl:px-8">
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="parties"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('context.parties.search_placeholder')"
                :on-search="onSearch"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
                :onSuccess="fetchParties"
                :entityName="t('context.parties.entity_name')"
                subject="interested_parties"
                :handleDelete="handleDelete"
            >
                <template #extra-search>
                    <span v-if="TEAMS_FEATURE_ENABLED" style="min-width: 200px">
                        <Select2
                            v-model="selectedTeam"
                            :values="teamOptions"
                            :display="displayTeamOption"
                            :placeholder="t('context.parties.team_filter_placeholder')"
                            test-id="parties-team-filter"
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
import BreadCrums from '@/components/breadCrums.vue'
import Table from '@/components/Table.vue'
import Can from '@/components/Can.vue'
import Select2 from '@/components/Select2.vue'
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
    deleteInterestedParty,
    getInterestedParties,
    INTERESTED_PARTIES_ERROR_I18N_PREFIX,
    type InterestedParty,
} from './endpoints'

type TeamFilterOption = OrganizationUnit | { id: string; name?: string }

const { t, locale } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const parties = ref<InterestedParty[]>([])
const loading = ref(true)
const searchLoading = ref(false)
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const searchTimeout = ref<ReturnType<typeof setTimeout>>()
const teamOptions = ref<TeamFilterOption[]>([])
const selectedTeam = ref<TeamFilterOption | null>(null)

const exportFilters = computed(() => ({
    search: searchQuery.value || undefined,
    teamId:
        selectedTeam.value?.id !== undefined && selectedTeam.value.id !== ''
            ? Number(selectedTeam.value.id)
            : undefined,
}))

const columns = ['Name', 'Type', 'Category', 'Owner', 'ReviewDate', 'Status']

const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Type: t('context.parties.col_type'),
        Category: t('context.parties.col_category'),
        Owner: t('context.parties.col_owner'),
        ReviewDate: t('context.parties.col_review_date'),
        Status: t('context.parties.col_status'),
    }
})

const crumbs = computed(() => [
    {
        name: t('nav.contextOfOrganization'),
        path: '/context-of-organization/interested-parties',
        icon: 'fa-solid fa-people-group',
    },
    { name: t('context.parties.breadcrumb'), path: '', icon: '' },
])

const displayTeamOption = (val?: TeamFilterOption | null) => {
    if (!val) return ''
    if (String(val.id) === '') return val.name || t('context.parties.all_teams')
    return val.name || ''
}

const tableRows = computed(() => {
    void locale.value
    return parties.value.map((party) => ({
        id: party.id,
        Name: party.name,
        Type: t(`context.parties.party_types.${party.partyType}`),
        Category: t(`context.parties.categories.${party.category}`),
        Owner: party.owner
            ? `${party.owner.fname || ''} ${party.owner.lname || ''}`.trim()
            : '—',
        ReviewDate: party.reviewDate ? new Date(party.reviewDate).toLocaleDateString() : '—',
        Status: t(`context.issues.statuses.${party.status}`),
    }))
})

const fetchParties = async () => {
    loading.value = true
    try {
        const teamId = selectedTeam.value?.id
        const response = await getInterestedParties(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined,
            teamId:
                teamId !== undefined && teamId !== '' ? Number(teamId) : undefined,
        })
        parties.value = response.data || []
        totalItems.value = response.totalCount || 0
        perPage.value = response.perPage || perPage.value
        currentPage.value = response.currentPage || currentPage.value
        totalPages.value = Math.ceil(totalItems.value / perPage.value) || 1
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, INTERESTED_PARTIES_ERROR_I18N_PREFIX) ||
                t('context.parties.toast_fetch_failed'),
            'error'
        )
        parties.value = []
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
        fetchParties()
    }, 300)
}

const handleDelete = (party: InterestedParty) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('context.parties.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteInterestedParty(party.id, authStore)
                toast.showToast(t('common.success'), t('context.parties.toast_deleted'), 'success')
                await fetchParties()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, INTERESTED_PARTIES_ERROR_I18N_PREFIX) ||
                        t('context.parties.toast_delete_failed'),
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
        fetchParties()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
        fetchParties()
    }
}

const handleSetPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
        fetchParties()
    }
}

watch(selectedTeam, () => {
    currentPage.value = 1
    fetchParties()
})

watch(locale, () => {
    if (teamOptions.value.length) {
        teamOptions.value[0] = { id: '', name: t('context.parties.all_teams') }
    }
})

onMounted(async () => {
    const units = await getOrgUnits('interested_parties', authStore).catch(() => [])
    teamOptions.value = [{ id: '', name: t('context.parties.all_teams') }, ...(units || [])]
    selectedTeam.value = teamOptions.value[0]
    await fetchParties()
})
</script>