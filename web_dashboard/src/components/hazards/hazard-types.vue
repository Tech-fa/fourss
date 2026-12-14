<template>
    <main id="main-content" class="p-6">
        <div class="bg-white rounded-lg border p-6">
            <div class="flex items-center justify-between mb-6">
                <div>
                    <h2 class="text-lg mb-1">{{ t('hazards.hazard_types.title') }}</h2>
                    <p class="text-neutral-600 text-sm">
                        {{ t('hazards.hazard_types.subtitle') }}
                    </p>
                </div>
            </div>

            <Table
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="hazardTypes"
                :total-pages="totalPages"
                :page="currentPage"
                :total="totalItems"
                :per-page="perPage"
                :on-next-page="handleNextPage"
                :on-previous-page="handlePreviousPage"
                :set-page="handleSetPage"
                :loading="isLoading"
                :search-loading="searchLoading"
                :search-placeholder="t('hazards.hazard_types.search_placeholder')"
                :on-search="onSearch"
                :on-success="fetchHazardTypes"
                :on-edit="(row: any) => openModal(row)"
                :entity-name="t('hazards.hazard_types.entity_name')"
                subject="hazard_types"
                :hideView="() => true"
                :hideDelete="(entity) => !!entity?.isDefault"
                :handleDelete="handleDelete"
                :skip-padding="true"
            >
                <template #extra-search>
                    <Can subject="hazard_types" :actions="['create']">
                        <IconTooltipButton
                            buttonStyle="primary"
                            class="flex items-center gap-2"
                            test-id="add-hazard-type-button"
                            :text="t('hazards.hazard_types.add_button')"
                            iconClass="fa-solid fa-plus"
                            @click="openModal()"
                        />
                    </Can>
                </template>
            </Table>
        </div>
    </main>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import Table from '../Table.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import HazardTypeModal from './hazard-type-modal.vue'
import {
    createHazardType,
    deleteHazardType,
    getHazardTypes,
    HAZARDS_ERROR_I18N_PREFIX,
    updateHazardType,
    type HazardType
} from './endpoints'
import { formatApiErrorMessage } from '@/util/util'
import IconTooltipButton from '../IconTooltipButton.vue'
import Can from '../Can.vue'

const { t, locale } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const isLoading = ref(false)
const formLoading = ref(false)
const searchQuery = ref('')
const searchLoading = ref(false)
const searchTimeout = ref()
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const hazardTypes = ref<HazardType[]>([])

const columns = ['Name']
const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name')
    }
})

const tableRows = computed(() =>
    hazardTypes.value.map((hazardType) => ({
        id: hazardType.id,
        Name: hazardType.name
    }))
)

const fetchHazardTypes = async (fromSearch = false) => {
    if (fromSearch) {
        searchLoading.value = true
    } else {
        isLoading.value = true
    }

    try {
        const response = await getHazardTypes(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined
        })
        hazardTypes.value = response?.data || []
        totalItems.value = response?.totalCount || 0
        perPage.value = response?.perPage || perPage.value
        currentPage.value = response?.currentPage || currentPage.value
        totalPages.value = Math.ceil(totalItems.value / perPage.value) || 1
    } catch (error: any) {
        console.error('Error fetching hazard types:', error)
        if (authStore.state.isLoggedIn) {
            toast.showToast(
                t('common.error'),
                formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                    t('hazards.hazard_types.toast_fetch_failed'),
                'error'
            )
        }
        hazardTypes.value = []
        totalItems.value = 0
        totalPages.value = 1
    } finally {
        if (fromSearch) {
            searchLoading.value = false
        } else {
            isLoading.value = false
        }
    }
}

const openModal = (row?: HazardType) => {
    dialogStore.openDialog(HazardTypeModal, {
        isEditMode: !!row,
        loading: formLoading,
        initialData: row,
        onClose: dialogStore.closeDialog,
        onSubmit: async (data: { id?: string; name: string }) => {
            try {
                formLoading.value = true
                if (row?.id) {
                    await updateHazardType(
                        row.id,
                        {
                            id: row.id,
                            name: data.name
                        },
                        authStore
                    )
                } else {
                    await createHazardType(
                        {
                            name: data.name
                        },
                        authStore
                    )
                }
                toast.showToast(
                    t('common.success'),
                    t('hazards.hazard_types.toast_saved'),
                    'success'
                )
                dialogStore.closeDialog()
                await fetchHazardTypes()
            } catch (error: any) {
                console.error('Error saving hazard type:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                        t('hazards.hazard_types.toast_save_failed'),
                    'error'
                )
            } finally {
                formLoading.value = false
            }
        }
    })
}

const handleDelete = async (item: any) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('hazards.hazard_types.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteHazardType(item.id, authStore)
                toast.showToast(
                    t('common.success'),
                    t('hazards.hazard_types.toast_deleted'),
                    'success'
                )
                await fetchHazardTypes()
            } catch (error: any) {
                console.error('Error deleting hazard type:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, HAZARDS_ERROR_I18N_PREFIX) ||
                        t('hazards.hazard_types.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialogStore.closeDialog()
            }
        },
        onCancel: dialogStore.closeDialog
    })
}

const onSearch = (value: string) => {
    if (searchTimeout.value) clearTimeout(searchTimeout.value)
    searchLoading.value = true
    searchTimeout.value = setTimeout(() => {
        searchQuery.value = value
        currentPage.value = 1
        searchLoading.value = false
        fetchHazardTypes(true)
    }, 300)
}

const handleNextPage = () => {
    if (currentPage.value < totalPages.value) {
        currentPage.value++
        fetchHazardTypes()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
        fetchHazardTypes()
    }
}

const handleSetPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
        fetchHazardTypes()
    }
}

onMounted(() => {
    fetchHazardTypes()
})
</script>
