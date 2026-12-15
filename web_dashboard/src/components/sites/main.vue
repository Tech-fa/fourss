<template>
    <div id="sites-main-container" class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <Can subject="sites" :actions="['create']">
                <IconTooltipButton
                    buttonStyle="secondary"
                    class="flex items-center gap-2"
                    href="/admin/sites/add"
                    test-id="add-site-button"
                    :text="t('sites.main.add_button')"
                    iconClass="fa-solid fa-plus"
                />
            </Can>
        </BreadCrums>

        <main id="main-content" class="pt-6 sm:px-2 2xl:px-8">
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="sites"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('sites.main.search_placeholder')"
                :on-search="onSearch"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
                :onSuccess="fetchSites"
                :entityName="t('sites.main.entity_name')"
                subject="sites"
                :handleDelete="handleDelete"
                :onEdit="handleEdit"
            >
                <template #extra-search>
                    <span style="min-width: 200px">
                        <Select2
                            v-model="selectedType"
                            :values="typeOptions"
                            :display="(val?: TypeFilter) => val?.label || ''"
                            :placeholder="t('sites.main.type_placeholder')"
                            test-id="sites-type-filter"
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
import BreadCrums from '../breadCrums.vue'
import Select2 from '../Select2.vue'
import Table from '../Table.vue'
import Can from '../Can.vue'
import { useAuthStore } from '@/stores/auth'
import { formatApiErrorMessage } from '@/util/util'
import { useDialog } from '@/stores/dialog'
import ConfirmDialog from '../ConfirmDialog.vue'
import { useToast } from '@/stores/notification'
import {
    deleteSite,
    getSites,
    SITES_ERROR_I18N_PREFIX,
    type Site,
    type SiteType,
} from './endpoints'

type TypeFilter = { id: string; label: string }

const { t, locale } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const searchQuery = ref('')
const loading = ref(true)
const searchLoading = ref(false)
const sites = ref<Site[]>([])
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const searchTimeout = ref<ReturnType<typeof setTimeout>>()
const selectedType = ref<TypeFilter | null>(null)

const siteTypes: SiteType[] = [
    'office',
    'plant',
    'warehouse',
    'construction_project',
    'telework',
    'other',
]

const typeOptions = computed((): TypeFilter[] => {
    void locale.value
    return [
        { id: '', label: t('sites.main.all_types') },
        ...siteTypes.map((id) => ({ id, label: t(`sites.types.${id}`) })),
    ]
})

const crumbs = computed(() => [
    {
        name: t('nav.sites'),
        path: '/admin/sites',
        icon: 'fa-solid fa-building',
    },
])

const columns = ['Name', 'Code', 'Type', 'City', 'MainOffice']

const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Code: t('sites.fields.code'),
        Type: t('sites.fields.type'),
        City: t('sites.fields.city'),
        MainOffice: t('sites.fields.is_main_office'),
    }
})

const tableRows = computed(() =>
    sites.value.map((site) => ({
        id: site.id,
        Name: site.name,
        Code: site.code || t('sites.main.na'),
        Type: t(`sites.types.${site.type}`),
        City: site.city || t('sites.main.na'),
        MainOffice: site.isMainOffice ? t('common.yes') : t('common.no'),
    }))
)

const onSearch = (value: string) => {
    if (searchTimeout.value) clearTimeout(searchTimeout.value)
    searchLoading.value = true
    searchTimeout.value = setTimeout(() => {
        searchQuery.value = value
        currentPage.value = 1
        searchLoading.value = false
        fetchSites()
    }, 300)
}

watch(selectedType, () => {
    currentPage.value = 1
    fetchSites()
})

watch(locale, () => {
    if (typeOptions.value.length) {
        const prev = selectedType.value?.id ?? ''
        selectedType.value =
            typeOptions.value.find((o) => o.id === prev) || typeOptions.value[0]
    }
})

const fetchSites = async () => {
    loading.value = true
    try {
        const typeId = selectedType.value?.id
        const response = await getSites(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined,
            type: typeId ? (typeId as SiteType) : undefined,
        })
        sites.value = response.data || []
        totalItems.value = response.totalCount || 0
        perPage.value = response.perPage || perPage.value
        currentPage.value = response.currentPage || currentPage.value
        totalPages.value = Math.ceil(totalItems.value / perPage.value) || 1
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                t('sites.main.toast_fetch_failed'),
            'error'
        )
        sites.value = []
        totalItems.value = 0
        totalPages.value = 1
    } finally {
        loading.value = false
    }
}

const handleEdit = (site: Site) => {
    router.push(`/admin/sites/${site.id}/edit`)
}

const handleDelete = async (item: Site) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('sites.main.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteSite(item.id, authStore)
                toast.showToast(t('common.success'), t('sites.main.toast_deleted'), 'success')
                await fetchSites()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                        t('sites.main.toast_delete_failed'),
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
        fetchSites()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
        fetchSites()
    }
}

const handleSetPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
        fetchSites()
    }
}

onMounted(async () => {
    selectedType.value = typeOptions.value[0]
    await fetchSites()
})
</script>