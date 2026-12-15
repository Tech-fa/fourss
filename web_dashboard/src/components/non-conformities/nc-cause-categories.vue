<template>
    <main id="main-content" class="p-6" test-id="nc-cause-categories-tab">
        <div class="flex items-center justify-between mb-6">
            <div>
                <h2 class="text-lg mb-1">{{ t('nc.causeCategories.title') }}</h2>
                <p class="text-neutral-600 text-sm">{{ t('nc.causeCategories.subtitle') }}</p>
            </div>
            <Can subject="nc_cause_categories" :actions="['create']">
                <AppButton
                    button-style="primary"
                    class="flex items-center gap-2"
                    test-id="nc-cause-category-add-button"
                    @click="openCreate"
                >
                    <i class="fa-solid fa-plus"></i>
                    {{ t('nc.causeCategories.addButton') }}
                </AppButton>
            </Can>
        </div>
        <Table
            :cols="tableCols"
            :column-labels="columnLabels"
            :rows="tableRows"
            :entities="categories"
            :loading="loading"
            :hide-view="() => true"
            :hide-search="true"
            :total="categories.length"
            :page="1"
            :total-pages="1"
            :per-page="categories.length || 1"
            :entity-name="t('nc.causeCategories.entityName')"
            subject="nc_cause_categories"
            :on-edit="handleEdit"
            :handle-delete="handleDelete"
            :on-success="fetchCategories"
            :on-next-page="noop"
            :on-previous-page="noop"
            :set-page="noop"
            test-id="nc-cause-categories-table"
        />
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Table from '../Table.vue'
import AppButton from '../AppButton.vue'
import Can from '../Can.vue'
import ConfirmDialog from '../ConfirmDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import NcCauseCategoryDialog from './nc-cause-category-dialog.vue'
import {
    NON_CONFORMITY_ERROR_I18N_PREFIX,
    createNcCauseCategory,
    deleteNcCauseCategory,
    listNcCauseCategories,
    updateNcCauseCategory,
    type NcCauseCategory,
} from './endpoints'

const { t, te } = useI18n()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()

const categories = ref<NcCauseCategory[]>([])
const loading = ref(true)
const noop = () => {}

const displayName = (cat: NcCauseCategory) => {
    if (cat.key) {
        const key = `nc.causeCategories.${cat.key}`
        if (te(key)) return t(key)
    }
    return cat.name
}

const tableCols = ['name', 'key', 'active']

const columnLabels = computed(() => ({
    name: t('nc.causeCategories.colName'),
    key: t('nc.causeCategories.colKey'),
    active: t('nc.causeCategories.colActive'),
}))

const tableRows = computed(() =>
    categories.value.map((cat) => ({
        id: cat.id,
        name: displayName(cat),
        key: cat.key || '—',
        active: cat.active === false ? t('common.no') : t('common.yes'),
        raw: cat,
    }))
)

const fetchCategories = async () => {
    loading.value = true
    try {
        categories.value = (await listNcCauseCategories(authStore)) || []
    } catch {
        categories.value = []
    } finally {
        loading.value = false
    }
}

const openCreate = () => {
    dialog.openDialog(NcCauseCategoryDialog, {
        isEdit: false,
        onClose: dialog.closeDialog,
        onSubmit: async (data: { name: string; key?: string; description?: string }) => {
            try {
                await createNcCauseCategory(data, authStore)
                toast.showToast(t('common.success'), t('nc.causeCategories.createSuccess'), 'success')
                dialog.closeDialog()
                await fetchCategories()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, NON_CONFORMITY_ERROR_I18N_PREFIX) ||
                        t('nc.causeCategories.saveError'),
                    'error'
                )
            }
        },
    })
}

const handleEdit = (row: { raw: NcCauseCategory }) => {
    const cat = row.raw
    dialog.openDialog(NcCauseCategoryDialog, {
        isEdit: true,
        category: cat,
        onClose: dialog.closeDialog,
        onSubmit: async (data: {
            name: string
            description?: string
            active?: boolean
        }) => {
            try {
                await updateNcCauseCategory(
                    cat.id,
                    {
                        name: data.name,
                        description: data.description,
                        active: data.active,
                    },
                    authStore
                )
                toast.showToast(t('common.success'), t('nc.causeCategories.updateSuccess'), 'success')
                dialog.closeDialog()
                await fetchCategories()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, NON_CONFORMITY_ERROR_I18N_PREFIX) ||
                        t('nc.causeCategories.saveError'),
                    'error'
                )
            }
        },
    })
}

const handleDelete = (row: { raw: NcCauseCategory }) => {
    dialog.openDialog(ConfirmDialog, {
        message: t('nc.causeCategories.deleteConfirm'),
        onConfirm: async () => {
            try {
                await deleteNcCauseCategory(row.raw.id, authStore)
                toast.showToast(t('common.success'), t('nc.causeCategories.deleteSuccess'), 'success')
                await fetchCategories()
            } catch (error: any) {
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(error?.response?.data, t, NON_CONFORMITY_ERROR_I18N_PREFIX) ||
                        t('nc.causeCategories.deleteError'),
                    'error'
                )
            } finally {
                dialog.closeDialog()
            }
        },
        onCancel: dialog.closeDialog,
    })
}

onMounted(fetchCategories)
</script>