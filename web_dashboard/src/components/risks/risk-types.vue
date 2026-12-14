<template>
    <div id="risk-types-section" class="bg-white rounded-lg border border-neutral-200 p-6">
        <div class="flex items-center justify-between mb-6">
            <div>
                <h2 class="text-lg mb-1">{{ t('risks.risk_types.title') }}</h2>
                <p class="text-neutral-600 text-sm">
                    {{ t('risks.risk_types.subtitle') }}
                </p>
            </div>
        </div>

        <Table
            :cols="columns"
            :column-labels="columnLabels"
            :rows="paginatedData"
            :entities="riskTypes"
            :total-pages="totalPages"
            :page="currentPage"
            :total="totalItems"
            :per-page="perPage"
            :on-next-page="handleNextPage"
            :on-previous-page="handlePreviousPage"
            :set-page="handleSetPage"
            :loading="isLoading"
            :search-loading="searchLoading"
            :on-search="(val: string) => { searchQuery = val }"
            :search-placeholder="t('risks.risk_types.search_placeholder')"
            :on-success="fetchRiskTypes"
            :on-edit="(row: any) => openModal(row)"
            :entity-name="t('risks.risk_types.entity_name')"
            subject="risk_types"
            :hideView="() => true"
            :handleDelete="handleDelete"
            :skip-padding="true"
        >
            <template #extra-search>
                <Can subject="risk_types" :actions="['create']">
                    <IconTooltipButton
                        buttonStyle="primary"
                        class="flex items-center gap-2"
                        test-id="add-risk-type-button"
                        :text="t('risks.risk_types.add_button')"
                        iconClass="fa-solid fa-plus"
                        :tooltip-placement="paginatedData.length > 0 ? 'left' : 'right'"
                        @click="openModal()"
                    />
                </Can>
            </template>
        </Table>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Table from '../Table.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import RiskTypeModal from './risk-type-modal.vue'
import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import { formatApiErrorMessage } from '@/util/util'
import IconTooltipButton from '../IconTooltipButton.vue'
import Can from '../Can.vue'
import type { RiskType } from '@/util/interfaces'

const { t, locale } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialogStore = useDialog()

const isLoading = ref(false)
const formLoading = ref(false)
const searchQuery = ref('')
const searchLoading = ref(false)
const searchTimeout = ref<ReturnType<typeof setTimeout>>()
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const riskTypes = ref<RiskType[]>([])

const columns = ['Name', 'Description']
const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Description: t('common.Description')
    }
})

const tableRows = computed(() => {
    void locale.value
    return riskTypes.value.map((riskType) => ({
        id: riskType.id,
        Name: riskType.name,
        Description: riskType.description?.trim()
            ? riskType.description
            : t('risks.risk_types.no_description')
    }))
})

const paginatedData = computed(() => {
    const start = (currentPage.value - 1) * perPage.value
    const end = start + perPage.value
    return tableRows.value.slice(start, end)
})

const updateLocalState = (data: RiskType[]) => {
    riskTypes.value = data
    totalItems.value = data.length
    totalPages.value = Math.ceil(data.length / perPage.value) || 1
    isLoading.value = false
}

const fetchRiskTypes = async (fromSearch = false) => {
    if (fromSearch) {
        searchLoading.value = true
    } else {
        isLoading.value = true
    }

    try {
        const query = searchQuery.value.trim()
            ? `?search=${encodeURIComponent(searchQuery.value.trim())}`
            : ''
        const response = await apiGet<RiskType[]>(`/risks/types${query}`, authStore)
        updateLocalState(response || [])
    } catch (error: any) {
        console.error('Error fetching risk types:', error)
        if (authStore.state.isLoggedIn) {
            toast.showToast(
                t('common.error'),
                formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                    t('risks.risk_types.toast_fetch_failed'),
                'error'
            )
        }
    } finally {
        if (fromSearch) {
            searchLoading.value = false
        } else {
            isLoading.value = false
        }
    }
}

const openModal = (riskType?: RiskType) => {
    dialogStore.openDialog(RiskTypeModal, {
        isEditMode: !!riskType,
        loading: formLoading,
        initialData: riskType,
        onClose: dialogStore.closeDialog,
        onSubmit: async (data: { id?: string; name: string; description?: string }) => {
            try {
                formLoading.value = true
                const payload = {
                    name: data.name,
                    description: data.description
                }
                if (riskType?.id) {
                    await apiPut(`/risks/types/${riskType.id}`, payload, authStore)
                } else {
                    await apiPost('/risks/types', payload, authStore)
                }
                toast.showToast(t('common.success'), t('risks.risk_types.toast_saved'), 'success')
                dialogStore.closeDialog()
                await fetchRiskTypes()
            } catch (error: any) {
                console.error('Error saving risk type:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                        t('risks.risk_types.toast_save_failed'),
                    'error'
                )
            } finally {
                formLoading.value = false
            }
        }
    })
}

const handleDelete = async (item: { id: string }) => {
    dialogStore.openDialog(ConfirmDialog, {
        message: t('risks.risk_types.delete_confirm'),
        onConfirm: async () => {
            try {
                await apiDelete(`/risks/types/${item.id}`, authStore)
                toast.showToast(t('common.success'), t('risks.risk_types.toast_deleted'), 'success')
                await fetchRiskTypes()
            } catch (error: any) {
                console.error('Error deleting risk type:', error)
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, 'errors.risk') ||
                        t('risks.risk_types.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialogStore.closeDialog()
            }
        },
        onCancel: dialogStore.closeDialog
    })
}

watch(searchQuery, () => {
    if (searchTimeout.value) {
        clearTimeout(searchTimeout.value)
    }
    searchTimeout.value = setTimeout(() => {
        currentPage.value = 1
        fetchRiskTypes(true)
    }, 300)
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

const handleSetPage = (page: number) => {
    currentPage.value = page
}

onMounted(() => {
    fetchRiskTypes()
})

onUnmounted(() => {
    if (searchTimeout.value) {
        clearTimeout(searchTimeout.value)
    }
})
</script>
