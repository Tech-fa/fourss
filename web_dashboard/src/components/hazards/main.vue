<template>
    <div id="hazards-main-container" class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <div class="flex items-center space-x-4">
                <div class="flex gap-4">
                    <Can subject="hazard_types" :actions="['read']">
                        <IconTooltipButton
                            buttonStyle="secondary"
                            class="flex items-center gap-2"
                            href="/plan/hazards/settings"
                            test-id="hazards-settings-button"
                            :text="t('common.settings')"
                            iconClass="fa-solid fa-gear"
                        />
                    </Can>

                    <Can subject="hazards" :actions="['create']">
                        <IconTooltipButton
                            buttonStyle="secondary"
                            class="flex items-center gap-2"
                            href="/plan/hazards/add"
                            test-id="add-hazard-button"
                            :text="t('hazards.main.add_button')"
                            iconClass="fa-solid fa-plus"
                        />
                    </Can>

                    <Can subject="hazards" :actions="['read']">
                        <ExportButton
                            endpoint="hazards/export"
                            :formats="['xlsx']"
                            filename-base="hazards"
                            :filter-params="hazardExportFilters"
                            test-id="hazards-export-button"
                        />
                    </Can>
                </div>
            </div>
        </BreadCrums>

        <main id="main-content" class="pt-6 sm:px-2 2xl:px-8">
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="hazards"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('hazards.main.search_placeholder')"
                :on-search="onSearch"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
                :onSuccess="fetchHazards"
                :entityName="t('hazards.main.entity_name')"
                :subject="'hazards'"
                :handleDelete="handleDelete"
                :onEdit="handleEdit"
            >
                <template #extra-search>
                    <span style="min-width: 200px">
                        <Select2
                            v-model="selectedHazardType"
                            :values="hazardTypeOptions"
                            :display="(val?: HazardTypeOption) => val?.name || ''"
                            :placeholder="t('hazards.main.hazard_type_placeholder')"
                            test-id="hazards-type-filter"
                        />
                    </span>
                    <span v-if="TEAMS_FEATURE_ENABLED" style="min-width: 200px">
                        <Select2
                            v-model="selectedOrgUnit"
                            :values="orgUnitOptions"
                            :display="displayOrgUnitOption"
                            :placeholder="t('hazards.main.org_unit_placeholder')"
                            test-id="hazards-org-unit-filter"
                        />
                    </span>
                </template>
            </Table>
        </main>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import IconTooltipButton from '../IconTooltipButton.vue'
import ExportButton from '../common/ExportButton.vue'
import BreadCrums from '../breadCrums.vue'
import Select2 from '../Select2.vue'
import Table from '../Table.vue'
import Can from '../Can.vue'
import { useAuthStore } from '@/stores/auth'
import { formatApiErrorMessage } from '@/util/util'
import { useDialog } from '@/stores/dialog'
import ConfirmDialog from '../ConfirmDialog.vue'
import { useToast } from '@/stores/notification'
import type { OrganizationUnit } from '@/util/interfaces'
import {
    deleteHazard,
    getHazardOrgUnits,
    getHazards,
    getHazardTypes,
    HAZARDS_ERROR_I18N_PREFIX,
    type Hazard,
    type HazardType
} from './endpoints'
import { TEAMS_FEATURE_ENABLED } from '@/util/teams-feature'

type HazardTypeOption = HazardType | { id: string; name: string }
type OrgUnitFilterOption = OrganizationUnit | { id: string; name?: string }

const { t, locale } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const hazardExportFilters = computed(() => ({
    search: searchQuery.value || undefined,
    hazardTypeId: selectedHazardType.value?.id || undefined,
    teamId: selectedOrgUnit.value?.id || undefined,
}))

const searchQuery = ref('')
const loading = ref(true)
const searchLoading = ref(false)
const hazards = ref<Hazard[]>([])
const hazardTypeOptions = ref<HazardTypeOption[]>([])
const selectedHazardType = ref<HazardTypeOption | null>(null)
const orgUnitOptions = ref<OrgUnitFilterOption[]>([])
const selectedOrgUnit = ref<OrgUnitFilterOption | null>(null)
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const searchTimeout = ref()

const crumbs = computed(() => [
    {
        name: t('nav.hazards'),
        path: '/plan/hazards',
        icon: 'fa-solid fa-triangle-exclamation'
    }
])

const columns = ['Name', 'Description', 'HazardType', 'RiskAssessments']

const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Description: t('common.Description'),
        HazardType: t('hazards.main.col_hazard_type'),
        RiskAssessments: t('hazards.main.col_risk_assessments'),
    }
})

const displayOrgUnit = (val?: OrganizationUnit | null) => {
    return val?.name || ''
}

const displayOrgUnitOption = (val?: OrgUnitFilterOption | null) => {
    if (!val) return ''
    if (String(val.id) === '') return val.name || t('hazards.main.all_org_units')
    return val.name || ''
}

const formatOrgUnitsList = (units: OrganizationUnit[] = []) => {
    if (!units.length) return t('hazards.main.no_org_units')
    return units.map((unit) => displayOrgUnit(unit)).join(', ')
}

const formatRiskAssessments = (hazard: Hazard) => {
    if (!hazard.riskAssessments?.length) return t('hazards.main.na')
    return hazard.riskAssessments.map((ra) => ra.name).join(', ')
}

const tableRows = computed(() => {
    void locale.value
    return hazards.value.map((hazard) => ({
        id: hazard.id,
        Name: hazard.name,
        Description: hazard.description || t('hazards.main.no_description'),
        HazardType: hazard.hazardType?.name || t('hazards.main.na'),
        RiskAssessments: formatRiskAssessments(hazard),
    }))
})

const onSearch = (value: string) => {
    if (searchTimeout.value) clearTimeout(searchTimeout.value)
    searchLoading.value = true
    searchTimeout.value = setTimeout(() => {
        searchQuery.value = value
        currentPage.value = 1
        searchLoading.value = false
        fetchHazards()
    }, 300)
}

watch([selectedHazardType, selectedOrgUnit], () => {
    currentPage.value = 1
    fetchHazards()
})

watch(locale, () => {
    syncFilterOptions()
})

const syncFilterOptions = () => {
    if (hazardTypeOptions.value.length) {
        hazardTypeOptions.value[0] = { id: '', name: t('hazards.main.all_hazard_types') }
    }
    if (orgUnitOptions.value.length) {
        orgUnitOptions.value[0] = { id: '', name: t('hazards.main.all_org_units') }
    }
}

const fetchHazards = async () => {
    loading.value = true
    try {
        const orgUnitId = selectedOrgUnit.value?.id
        const response = await getHazards(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined,
            hazardTypeId: selectedHazardType.value?.id || undefined,
            teamId:
                orgUnitId !== undefined && orgUnitId !== ''
                    ? Number(orgUnitId)
                    : undefined
        })
        hazards.value = response.data || []
        totalItems.value = response.totalCount || 0
        perPage.value = response.perPage || perPage.value
        currentPage.value = response.currentPage || currentPage.value
        totalPages.value = Math.ceil(totalItems.value / perPage.value) || 1
    } catch (error: any) {
        console.error('Error fetching hazards:', error)
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                t('hazards.main.toast_fetch_failed'),
            'error'
        )
        hazards.value = []
        totalItems.value = 0
        totalPages.value = 1
    } finally {
        loading.value = false
    }
}

const loadFilters = async () => {
    const [typesResponse, units] = await Promise.all([
        getHazardTypes(authStore, { page: 1, perPage: 100 }),
        getHazardOrgUnits(authStore)
    ])
    hazardTypeOptions.value = [
        { id: '', name: t('hazards.main.all_hazard_types') },
        ...(typesResponse?.data || [])
    ]
    orgUnitOptions.value = [
        { id: '', name: t('hazards.main.all_org_units') },
        ...(units || [])
    ]
    selectedHazardType.value = hazardTypeOptions.value[0]
    selectedOrgUnit.value = orgUnitOptions.value[0]
}

const handleEdit = (hazard: Hazard) => {
    router.push(`/plan/hazards/${hazard.id}/edit`)
}

const handleDelete = async (item: Hazard) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('hazards.main.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteHazard(item.id, authStore)
                toast.showToast(t('common.success'), t('hazards.main.toast_deleted'), 'success')
                await fetchHazards()
            } catch (error: any) {
                console.error('Error deleting hazard:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                        t('hazards.main.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialogStore.closeDialog()
            }
        },
        onCancel: dialogStore.closeDialog
    })
}

const handleNextPage = () => {
    if (currentPage.value < totalPages.value) {
        currentPage.value++
        fetchHazards()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
        fetchHazards()
    }
}

const handleSetPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
        fetchHazards()
    }
}

onMounted(async () => {
    await loadFilters()
    await fetchHazards()
})
</script>
