<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <div class="p-4 sm:p-6 lg:p-8">
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="instruments"
                :page="currentPage"
                :total="totalItems"
                :per-page="perPage"
                :total-pages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('legalRegister.instruments.search_placeholder')"
                :on-search="onSearch"
                :on-next-page="handleNextPage"
                :on-previous-page="handlePreviousPage"
                :set-page="handleSetPage"
                :on-success="fetchInstruments"
                :entity-name="t('legalRegister.instruments.entity_name')"
                subject="legal_instruments"
                :view-path="(row) => `/plan/legal-register/instruments/${row.id}`"
                :edit-path="(row) => `/plan/legal-register/instruments/${row.id}/edit`"
                :handle-delete="confirmDelete"
            >
                <template #extra-search>
                    <Can subject="legal_instruments" :actions="['create']">
                        <AppButton
                            buttonStyle="primary"
                            href="/plan/legal-register/instruments/add"
                            test-id="add-legal-instrument"
                        >
                            {{ t('legalRegister.instruments.add_button') }}
                        </AppButton>
                    </Can>
                </template>
            </Table>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import Table from '@/components/Table.vue'
import { useAuthStore } from '@/stores/auth'
import { useDialog } from '@/stores/dialog'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    deleteInstrument,
    LEGAL_ERROR_I18N_PREFIX,
    listInstruments,
    type LegalInstrument,
} from './endpoints'

const { t, locale } = useI18n()
const authStore = useAuthStore()
const dialog = useDialog()
const toast = useToast()

const instruments = ref<LegalInstrument[]>([])
const loading = ref(true)
const searchLoading = ref(false)
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)

const crumbs = computed(() => [
    { name: t('nav.legalRegister'), path: '/plan/legal-register', icon: 'fa-solid fa-gavel' },
    { name: t('legalRegister.instruments.title'), path: '/plan/legal-register/instruments', icon: 'fa-solid fa-book' },
])

const columns = ['Title', 'Citation', 'Jurisdiction', 'Requirements']
const columnLabels = computed(() => {
    void locale.value
    return {
        Title: t('common.Name'),
        Citation: t('legalRegister.instruments.col_citation'),
        Jurisdiction: t('legalRegister.filters.jurisdiction'),
        Requirements: t('legalRegister.instruments.col_requirements'),
    }
})

const tableRows = computed(() =>
    instruments.value.map((row) => ({
        id: row.id,
        Title: row.title,
        Citation: row.citation,
        Jurisdiction: t(`legalRegister.jurisdiction.${row.jurisdiction}`),
        Requirements: String(row.visibleRequirementCount ?? row.requirementCount ?? 0),
    })),
)

const fetchInstruments = async () => {
    loading.value = true
    try {
        const res = await listInstruments(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined,
        })
        instruments.value = res.data
        totalItems.value = res.totalCount
        totalPages.value = Math.max(1, Math.ceil(res.totalCount / res.perPage))
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                t('legalRegister.instruments.load_failed'),
            'error',
        )
    } finally {
        loading.value = false
        searchLoading.value = false
    }
}

const onSearch = (q: string) => {
    searchQuery.value = q
    searchLoading.value = true
    currentPage.value = 1
    void fetchInstruments()
}

const handleNextPage = () => {
    if (currentPage.value < totalPages.value) {
        currentPage.value += 1
        void fetchInstruments()
    }
}
const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value -= 1
        void fetchInstruments()
    }
}
const handleSetPage = (p: number) => {
    currentPage.value = p
    void fetchInstruments()
}

const confirmDelete = (row: { id: string }) => {
    dialog.openDialog(ConfirmDialog, {
        message: t('legalRegister.instruments.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteInstrument(row.id, authStore)
                toast.showToast(t('common.success'), t('legalRegister.instruments.deleted'), 'success')
                await fetchInstruments()
            } catch (e: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(e?.response?.data, t, LEGAL_ERROR_I18N_PREFIX) ||
                        t('legalRegister.instruments.load_failed'),
                    'error',
                )
            } finally {
                dialog.closeDialog()
            }
        },
    })
}

onMounted(fetchInstruments)
</script>