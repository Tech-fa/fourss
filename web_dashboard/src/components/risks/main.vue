<template>
    <BreadCrums v-if="!embedded" :crumbs="crumbs">
        <div class="flex items-center gap-4">
            <div class="flex gap-4">
                <Can :subjects="['risk_settings', 'risk_factors', 'risk_ranges']" :actions="['read']">
                    <IconTooltipButton buttonStyle="secondary" class="flex items-center gap-2" :href="settingsHref"
                        test-id="settings-button" :text="t('common.settings')" iconClass="fa-solid fa-gear" />
                </Can>
                <Can subject="risk_assessments" :actions="['create']">
                    <IconTooltipButton test-id="add-assessment-button" buttonStyle="secondary"
                        class="flex items-center gap-2" :href="addHref" :text="t('risks.main.add_assessment')"
                        iconClass="fa-solid fa-plus" />
                </Can>
            </div>
        </div>
    </BreadCrums>

    <main :id="embedded ? undefined : 'main-content'" :class="embedded ? '' : 'pt-6 sm:px-2 2xl:px-8'">
        <div id="search-filter" class="mb-6 ">
            <div class="flex gap-4">
                <div class="flex-1">
                    <div class="relative">
                        <AppInput test-id="assessment-search-input" v-model="searchQuery" @input="handleSearch"
                            type="text" :placeholder="t('risks.main.search_placeholder')"
                            class="w-full px-4 py-2 ps-10 border border-neutral-200 rounded-md" />
                        <i class="fa-solid fa-search absolute start-3 top-3 text-neutral-400"></i>
                    </div>
                </div>
                <div class="flex gap-2">
                    <span style="min-width: 250px" test-id="activity-filter">
                        <Select2 :key="`activity-${filterI18nKey}`" v-model="filterData.activity"
                            :values="activities || []" :display="displayActivity"
                            :placeholder="t('risks.main.filter_all_activities')"
                            @update:modelValue="(val) => handleFilterChange(val, 'activity')" />
                    </span>
                    <!-- <span v-if="TEAMS_FEATURE_ENABLED" style="min-width: 150px" test-id="orgunit-filter">
                        <Select2 :key="`ou-${filterI18nKey}`" v-model="filterData.organizationUnit"
                            :values="organizationUnits || []" :display="displayOrganizationUnit"
                            :placeholder="t('risks.main.filter_all_org_units')" @update:modelValue="
                                (val) => handleFilterChange(val, 'organizationUnit')
                            " />
                    </span> -->
                    <span v-if="sitesModuleEnabled" style="min-width: 150px" test-id="site-filter">
                        <Select2 :key="`site-${filterI18nKey}`" v-model="filterData.site"
                            :values="siteFilterOptions || []" :display="displaySiteFilter"
                            :placeholder="t('risks.main.filter_all_sites')"
                            @update:modelValue="(val) => handleFilterChange(val, 'site')" />
                    </span>
                    <template v-if="embedded">
                        <Can :subjects="['risk_settings', 'risk_factors', 'risk_ranges']" :actions="['read']">
                            <IconTooltipButton buttonStyle="secondary" class="flex items-center gap-2"
                                :href="settingsHref" test-id="settings-button" :text="t('common.settings')"
                                iconClass="fa-solid fa-gear" />
                        </Can>
                        <Can subject="risk_assessments" :actions="['create']">
                            <IconTooltipButton test-id="add-assessment-button" buttonStyle="secondary"
                                class="flex items-center gap-2" :href="addHref" :text="t('risks.main.add_assessment')"
                                iconClass="fa-solid fa-plus" />
                        </Can>
                    </template>
                </div>
            </div>
        </div>

        <Table test-id="assessment-table" :cols="columns" :column-labels="columnLabels" :skip-padding="true"
            :rows="rows" :entities="risks.data" :total-pages="totalPages" :page="currentPage" :total="totalRisks"
            :per-page="perPage" :on-next-page="handleNextPage" :on-previous-page="handlePreviousPage"
            :set-page="setPage" :entity-name="t('risks.main.entity_name')" :on-success="handleSuccess"
            :loading="loading" subject="risk_assessments"
            :edit-path="(row: any) => processId ? riskPaths.assessmentEdit(processId, row.id) : PROCESS_ROOT"
            :view-path="assessmentViewPath" :handle-delete="handleDelete" />
    </main>
</template>

<script setup lang="ts">
import { type PaginatedResponse, type RiskAssessment } from '@/util/interfaces'
import AppButton from '../AppButton.vue'
import Table from '../Table.vue'
import { onMounted, onUnmounted, ref, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { storeToRefs } from 'pinia'
import { apiGet } from '@/util/api'
import { getOrgUnits } from '@/components/common/endpoints'
import { TEAMS_FEATURE_ENABLED } from '@/util/teams-feature'
import { DateTime } from 'luxon'
import BreadCrums from '../breadCrums.vue'
import Select2 from '../Select2.vue'
import { useToast } from '@/stores/notification'
import AppInput from '../AppInput.vue'
import Can from '../Can.vue'
import { useDialog } from '@/stores/dialog'
import ConfirmDialog from '../ConfirmDialog.vue'
import { apiDelete } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import { getSiteOptions, type SiteSummary } from '@/components/sites/endpoints'
import IconTooltipButton from '../IconTooltipButton.vue'
import { PROCESS_ROOT, resolveProcessId } from '../processes/process-paths'
import { riskCrumbs, riskPaths } from './paths'
import { inheritedTeamNames } from './inherited-teams'

const props = withDefaults(
    defineProps<{
        embedded?: boolean
        processId?: string
    }>(),
    {
        embedded: false
    }
)

const { t, locale } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const { locale: appLocale } = storeToRefs(authStore)
const toast = useToast()
const dialog = useDialog()

const sitesModuleEnabled = computed(() =>
    authStore.hasPermissions({ subject: 'sites', actions: ['read'] })
)

const filterI18nKey = computed(() => `${locale.value}-${appLocale.value}`)

const processId = computed(() => resolveProcessId(route, props.processId))

const crumbs = computed(() => {
    void locale.value
    return riskCrumbs(t, processId.value)
})

const addHref = computed(() =>
    processId.value ? riskPaths.assessmentsAdd(processId.value) : PROCESS_ROOT
)

const settingsHref = computed(() =>
    processId.value ? riskPaths.settings(processId.value) : PROCESS_ROOT
)

const assessmentViewPath = (row: { id?: string | number }) => {
    const id = processId.value
    if (id && row.id) return riskPaths.assessmentView(id, row.id)
    return PROCESS_ROOT
}

const columns = computed(() => {
    const cols = ['Name', 'Activity', 'Organization Unit']
    if (sitesModuleEnabled.value) cols.push('Site')
    cols.push('Assessment Date', 'Created By')
    return cols
})

const columnLabels = computed(() => {
    const labels: Record<string, string> = {
        Name: t('risks.main.col_name'),
        Activity: t('risks.main.col_activity'),
        'Organization Unit': t('risks.main.col_org_unit'),
        'Assessment Date': t('risks.main.col_assessment_date'),
        'Created By': t('risks.main.col_created_by')
    }
    if (sitesModuleEnabled.value) {
        labels.Site = t('risks.main.col_site')
    }
    return labels
})

const risks = ref<PaginatedResponse<RiskAssessment>>({
    data: [],
    currentPage: 1,
    totalCount: 0,
    perPage: 10
})
const rows = ref<{ [key: string]: any }[]>([])

const currentPage = ref(1)
const totalPages = ref(1)
const totalRisks = ref(1)
const perPage = ref(5)
const loading = ref(false)
const error = ref<string | null>(null)
const searchQuery = ref('')
const searchTimeout = ref<ReturnType<typeof setTimeout>>()
const filterData = ref<any>({})
const apiActivities = ref<any[]>([])
const apiOrganizationUnits = ref<any[]>([])
const activities = ref<any[]>([])
const organizationUnits = ref<any[]>([])
const siteFilterOptions = ref<any[]>([])

const displayActivity = (val?: any) =>
    val?.id ? val?.name : t('risks.main.filter_all_activities')

const displayOrganizationUnit = (item: any) => {
    if (!item?.id) return item?.name || t('risks.main.filter_all_org_units')
    return item?.name || ''
}

const displaySiteFilter = (item?: SiteSummary | { id?: string; name?: any } | null) => {
    if (!item?.id) return t('risks.main.filter_all_sites')
    const name = typeof item.name === 'string' ? item.name : ''
    return name || (item as SiteSummary).code || String(item.id)
}

const formatAssessmentDate = (ts: number) => {
    const lang = locale.value === 'ar' ? 'ar' : 'en'
    return DateTime.fromMillis(+ts)
        .setZone('utc')
        .setLocale(lang)
        .toFormat('dd MMM yyyy')
}

const siteRowLabel = (risk: RiskAssessment) => {
    if (!risk.site) return t('risks.main.na')
    return risk.site.name || risk.site.code || risk.site.id
}

const mapRows = (list: RiskAssessment[]) => {
    const na = t('risks.main.na')
    return list.map((risk) => {
        const row: Record<string, any> = {
            id: risk.id,
            Name: risk.name,
            Activity: risk.activity?.name || na,
            'Organization Unit': inheritedTeamNames(risk) || na,
            'Assessment Date': formatAssessmentDate(risk.assessmentDate),
            'Created By': `${risk.createdBy?.fname || ''} ${risk.createdBy?.lname || ''}`
        }
        if (sitesModuleEnabled.value) {
            row.Site = siteRowLabel(risk)
        }
        return row
    })
}

const applyOrganizationUnitFromQuery = () => {
    const queryOrgUnitId = route.query.organizationUnit
    if (!queryOrgUnitId || !filterData.value?.organizationUnit) return
    const ouRows = organizationUnits.value
    const match = ouRows.find((o: any) => String(o.id) === String(queryOrgUnitId))
    if (match) {
        filterData.value.organizationUnit = match
    }
}

const rebuildFilterOptions = () => {
    const prevActivityId = filterData.value?.activity?.id ?? ''
    const prevOuId =
        filterData.value?.organizationUnit?.id ??
        route.query.organizationUnit ??
        ''
    const prevSiteId = filterData.value?.site?.id ?? ''

    const actRows = [{ id: '', name: '' }, ...apiActivities.value]
    const ouRows = [{ id: '', name: t('risks.main.filter_all_org_units') }, ...apiOrganizationUnits.value]

    activities.value = actRows
    organizationUnits.value = ouRows

    filterData.value = {
        activity: actRows.find((a: any) => a.id === prevActivityId) ?? actRows[0],
        organizationUnit: ouRows.find((o: any) => String(o.id) === String(prevOuId)) ?? ouRows[0],
        site:
            siteFilterOptions.value.find((s: any) => String(s.id) === String(prevSiteId)) ??
            siteFilterOptions.value[0] ??
            null
    }
}

watch([locale, appLocale], () => {
    rebuildFilterOptions()
    rows.value = mapRows(risks.value.data)
})

watch(
    [filterData, currentPage],
    () => {
        fetchRisks()
    },
    { deep: true }
)

const fetchRisks = async () => {
    loading.value = true
    error.value = null
    try {
        const searchParam = searchQuery.value ? `&search=${searchQuery.value}` : ''
        const activityParam = filterData.value.activity?.id
            ? `&activity=${filterData.value.activity.id}`
            : ''
        const organizationUnitParam = filterData.value.organizationUnit?.id
            ? `&team=${filterData.value.organizationUnit.id}`
            : ''
        const siteParam = filterData.value.site?.id
            ? `&siteId=${filterData.value.site.id}`
            : ''
        const processParam = props.processId ? `&processId=${props.processId}` : ''

        const response = await apiGet<PaginatedResponse<RiskAssessment>>(
            `/risks/assessments?perPage=${perPage.value}&page=${currentPage.value}${searchParam}${activityParam}${organizationUnitParam}${siteParam}${processParam}`,
            authStore
        )
        rows.value = mapRows(response.data)
        risks.value = response
        totalPages.value = Math.ceil(response.totalCount / perPage.value)
        totalRisks.value = response.totalCount
    } catch (err) {
        console.error(err)
        if (authStore.state.isLoggedIn) {
            toast.showToast(t('common.error'), t('risks.main.toast_fetch_failed'), 'error')
        }
    } finally {
        loading.value = false
    }
}

const fetchFilterOptions = async () => {
    loading.value = true
    error.value = null
    try {
        const [activitiesResponse, organizationUnitsResponse] = await Promise.all([
            apiGet<any>('/risks/activities', authStore).catch((err) => {
                console.error('Error fetching activities filter:', err)
                return [] as any[]
            }),
            getOrgUnits('risk_assessments', authStore).catch((err) => {
                console.error('Error fetching team filter:', err)
                return []
            })
        ])

        apiActivities.value = Array.isArray(activitiesResponse) ? activitiesResponse : []
        apiOrganizationUnits.value = Array.isArray(organizationUnitsResponse)
            ? organizationUnitsResponse
            : []

        if (sitesModuleEnabled.value) {
            try {
                const sitesResponse = await getSiteOptions(authStore)
                siteFilterOptions.value = [
                    { id: '', name: t('risks.main.filter_all_sites') },
                    ...(sitesResponse || [])
                ]
            } catch (err) {
                console.error('Error fetching sites filter:', err)
                siteFilterOptions.value = [{ id: '', name: t('risks.main.filter_all_sites') }]
            }
        } else {
            siteFilterOptions.value = []
        }

        rebuildFilterOptions()
    } catch (err) {
        toast.showToast(t('common.error'), t('risks.main.toast_filters_failed'), 'error')
    } finally {
        loading.value = false
    }
}

const handleSearch = () => {
    if (searchTimeout.value) {
        clearTimeout(searchTimeout.value)
    }

    searchTimeout.value = setTimeout(() => {
        currentPage.value = 1
        fetchRisks()
    }, 300)
}

onUnmounted(() => {
    if (searchTimeout.value) {
        clearTimeout(searchTimeout.value)
    }
})

const handleNextPage = () => {
    if (currentPage.value < totalPages.value) {
        currentPage.value++
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
    }
}

const setPage = (page: number) => {
    currentPage.value = page
}

const handleSuccess = () => {
    fetchRisks()
}

const handleFilterChange = (value: any, type: 'activity' | 'organizationUnit' | 'site') => {
    filterData.value[type] =
        value ??
        (type === 'activity'
            ? { id: '', name: '' }
            : type === 'site'
                ? { id: '', name: t('risks.main.filter_all_sites') }
                : { id: '', name: t('risks.main.filter_all_org_units') })
    currentPage.value = 1
}

const handleDelete = (assessment: any) => {
    dialog.openDialog(ConfirmDialog, {
        message: t('risks.main.delete_confirm', { name: assessment.name }),
        onConfirm: async () => {
            try {
                await apiDelete(`/risks/assessments/${assessment.id}`, authStore)
                toast.showToast(t('common.success'), t('risks.main.toast_deleted'), 'success')

                await fetchRisks()
            } catch (error: any) {
                console.error('Error deleting risk assessment:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                    t('risks.main.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialog.closeDialog()
            }
        },
        onCancel: dialog.closeDialog
    })
}

onMounted(async () => {
    await fetchFilterOptions()
    applyOrganizationUnitFromQuery()
    fetchRisks()
})
</script>
