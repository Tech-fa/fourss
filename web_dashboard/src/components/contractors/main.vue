<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <div class="flex gap-4">
                <Can subject="contractors" :actions="['create']">
                    <IconTooltipButton
                        buttonStyle="secondary"
                        href="/operations/contractors/add"
                        test-id="add-contractor-button"
                        :text="t('contractors.main.add_button')"
                        iconClass="fa-solid fa-plus"
                    />
                </Can>
                <Can subject="contractors" :actions="['read']">
                    <ExportButton
                        endpoint="contractors/export"
                        :formats="['xlsx']"
                        filename-base="contractors"
                        :filter-params="exportFilters"
                        test-id="contractors-export-button"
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
                :entities="contractors"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('contractors.main.search_placeholder')"
                :on-search="onSearch"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
                :onSuccess="fetchContractors"
                :entityName="t('contractors.main.entity_name')"
                subject="contractors"
                :handleDelete="handleDelete"
                :onEdit="handleEdit"
                :viewPath="viewPath"
            >
                <template #extra-search>
                    <span style="min-width: 200px">
                        <Select2
                            v-model="selectedSite"
                            :values="siteOptions"
                            :display="displaySiteOption"
                            :placeholder="t('contractors.main.site_filter_placeholder')"
                            test-id="contractors-site-filter"
                        />
                    </span>
                    <span style="min-width: 200px">
                        <Select2
                            v-model="selectedPrequal"
                            :values="prequalOptions"
                            :display="(o?: FilterOption) => o?.label || ''"
                            :placeholder="t('contractors.main.prequal_filter_placeholder')"
                            test-id="contractors-prequal-filter"
                        />
                    </span>
                    <span style="min-width: 200px">
                        <Select2
                            v-model="selectedCertStatus"
                            :values="certStatusOptions"
                            :display="(o?: FilterOption) => o?.label || ''"
                            :placeholder="t('contractors.main.cert_status_filter_placeholder')"
                            test-id="contractors-cert-status-filter"
                        />
                    </span>
                    <span style="min-width: 160px">
                        <Select2
                            v-model="selectedStatus"
                            :values="statusOptions"
                            :display="(o?: FilterOption) => o?.label || ''"
                            :placeholder="t('contractors.main.status_filter_placeholder')"
                            test-id="contractors-status-filter"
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
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import ExportButton from '@/components/common/ExportButton.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import { getSiteOptions, type SiteSummary } from '@/components/sites/endpoints'
import {
    CONTRACTORS_ERROR_I18N_PREFIX,
    deleteContractor,
    listContractors,
    type CertificateStatus,
    type Contractor,
    type ContractorPrequalificationResult,
    type ContractorStatus,
} from './endpoints'

type FilterOption = { id: string; label: string }
type SiteFilterOption = SiteSummary | (FilterOption & { name?: string })

const { t, locale } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const contractors = ref<Contractor[]>([])
const loading = ref(true)
const searchLoading = ref(false)
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const searchTimeout = ref<ReturnType<typeof setTimeout>>()
const siteOptions = ref<SiteFilterOption[]>([])
const selectedSite = ref<SiteFilterOption | null>(null)
const selectedPrequal = ref<FilterOption | null>(null)
const selectedCertStatus = ref<FilterOption | null>(null)
const selectedStatus = ref<FilterOption | null>(null)

const columns = ['Name', 'Trade', 'Prequalification', 'Status', 'Certificates']

const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Trade: t('contractors.main.col_trade'),
        Prequalification: t('contractors.main.col_prequalification'),
        Status: t('contractors.main.col_status'),
        Certificates: t('contractors.main.col_certificates'),
    }
})

const crumbs = computed(() => [
    {
        name: t('nav.operations'),
        path: '/operations/contractors',
        icon: 'fa-solid fa-hard-hat',
    },
    { name: t('contractors.main.breadcrumb'), path: '', icon: '' },
])

const allOption = (label: string): FilterOption => ({ id: '', label })

const prequalOptions = computed((): FilterOption[] => {
    void locale.value
    const keys: ContractorPrequalificationResult[] = [
        'not_assessed',
        'approved',
        'approved_with_conditions',
        'not_approved',
    ]
    return [
        allOption(t('contractors.main.all_prequal')),
        ...keys.map((id) => ({
            id,
            label: t(`contractors.prequalification_result.${id}`),
        })),
    ]
})

const certStatusOptions = computed((): FilterOption[] => {
    void locale.value
    const keys: CertificateStatus[] = ['valid', 'expiring', 'expired', 'missing']
    return [
        allOption(t('contractors.main.all_cert_status')),
        ...keys.map((id) => ({
            id,
            label: t(`contractors.certificate_status.${id}`),
        })),
    ]
})

const statusOptions = computed((): FilterOption[] => {
    void locale.value
    const keys: ContractorStatus[] = ['active', 'inactive']
    return [
        allOption(t('contractors.main.all_status')),
        ...keys.map((id) => ({
            id,
            label: t(`contractors.status.${id}`),
        })),
    ]
})

const exportFilters = computed(() => ({
    search: searchQuery.value || undefined,
    siteId: selectedSite.value?.id || undefined,
    prequalificationResult: (selectedPrequal.value?.id || undefined) as
        | ContractorPrequalificationResult
        | undefined,
    certificateStatus: (selectedCertStatus.value?.id || undefined) as
        | CertificateStatus
        | undefined,
    status: (selectedStatus.value?.id || undefined) as ContractorStatus | undefined,
}))

const siteOptionName = (val: SiteFilterOption) =>
    'name' in val && val.name ? val.name : ''

const displaySiteOption = (val?: SiteFilterOption | null) => {
    if (!val) return ''
    if (String(val.id) === '') return siteOptionName(val) || t('contractors.main.all_sites')
    return siteOptionName(val)
}

const certificateSummary = (c: Contractor) =>
    [
        `WSIB: ${t(`contractors.certificate_status.${c.wsibCertificateStatus}`)}`,
        `${t('contractors.main.insurance_short')}: ${t(`contractors.certificate_status.${c.insuranceCertificateStatus}`)}`,
        `COR: ${t(`contractors.certificate_status.${c.corCertificateStatus}`)}`,
    ].join(' · ')

const tableRows = computed(() => {
    void locale.value
    return contractors.value.map((c) => ({
        id: c.id,
        Name: c.name,
        Trade: c.trade || t('contractors.main.na'),
        Prequalification: t(`contractors.prequalification_result.${c.prequalificationResult}`),
        Status: t(`contractors.status.${c.status}`),
        Certificates: certificateSummary(c),
    }))
})

const viewPath = (row: { id: string }) => `/operations/contractors/${row.id}`

const handleEdit = (contractor: Contractor) => {
    router.push(`/operations/contractors/${contractor.id}/edit`)
}

const fetchContractors = async () => {
    loading.value = true
    try {
        const response = await listContractors(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined,
            siteId: selectedSite.value?.id || undefined,
            prequalificationResult: (selectedPrequal.value?.id || undefined) as
                | ContractorPrequalificationResult
                | undefined,
            certificateStatus: (selectedCertStatus.value?.id || undefined) as
                | CertificateStatus
                | undefined,
            status: (selectedStatus.value?.id || undefined) as ContractorStatus | undefined,
        })
        contractors.value = response.data || []
        totalItems.value = response.totalCount || 0
        perPage.value = response.perPage || perPage.value
        currentPage.value = response.currentPage || currentPage.value
        totalPages.value = Math.ceil(totalItems.value / perPage.value) || 1
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                t('contractors.main.toast_fetch_failed'),
            'error',
        )
        contractors.value = []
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
        fetchContractors()
    }, 300)
}

const handleDelete = (contractor: Contractor) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('contractors.main.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteContractor(authStore, contractor.id)
                toast.showToast(t('common.success'), t('contractors.main.toast_deleted'), 'success')
                await fetchContractors()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                        t('contractors.main.toast_delete_failed'),
                    'error',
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
        currentPage.value += 1
        fetchContractors()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value -= 1
        fetchContractors()
    }
}

const handleSetPage = (page: number) => {
    currentPage.value = page
    fetchContractors()
}

watch([selectedSite, selectedPrequal, selectedCertStatus, selectedStatus], () => {
    currentPage.value = 1
    fetchContractors()
})

onMounted(async () => {
    try {
        const sites = await getSiteOptions(authStore)
        siteOptions.value = [
            { id: '', name: t('contractors.main.all_sites') },
            ...(sites || []),
        ]
    } catch {
        siteOptions.value = [{ id: '', name: t('contractors.main.all_sites') }]
    }
    await fetchContractors()
})
</script>