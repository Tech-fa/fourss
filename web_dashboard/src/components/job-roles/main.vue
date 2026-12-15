<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <div class="p-4 sm:p-6 lg:p-8">
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="jobRoles"
                :page="currentPage"
                :total="totalItems"
                :per-page="perPage"
                :total-pages="totalPages"
                :loading="loading"
                :search-loading="searchLoading"
                :search-placeholder="t('job_roles.main.search_placeholder')"
                :on-search="onSearch"
                :on-next-page="handleNextPage"
                :on-previous-page="handlePreviousPage"
                :set-page="handleSetPage"
                :on-success="fetchJobRoles"
                :entity-name="t('job_roles.main.entity_name')"
                subject="job_roles"
                :hide-view="() => true"
                :on-edit="openEdit"
                :handle-delete="confirmDelete"
            >
                <template #extra-search>
                    <Can subject="job_roles" :actions="['create']">
                        <AppButton buttonStyle="primary" test-id="add-job-role-button" @click="openCreate">
                            <i class="fa-solid fa-plus mr-2"></i>
                            {{ t('job_roles.main.add_button') }}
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
import JobRoleDialog from './job-role-dialog.vue'
import {
    createJobRole,
    deleteJobRole,
    getJobRoles,
    JOB_ROLES_ERROR_I18N_PREFIX,
    updateJobRole,
    type JobRole,
} from './endpoints'

const { t, locale } = useI18n()
const authStore = useAuthStore()
const dialog = useDialog()
const toast = useToast()

const jobRoles = ref<JobRole[]>([])
const loading = ref(true)
const searchLoading = ref(false)
const searchQuery = ref('')
const searchTimeout = ref<ReturnType<typeof setTimeout>>()
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const formLoading = ref(false)

const crumbs = computed(() => [
    {
        name: t('nav.jobRoles'),
        path: '/admin/job-roles',
        icon: 'fa-solid fa-id-badge',
    },
])

const columns = ['Name', 'Category', 'Active']
const columnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Category: t('job_roles.fields.category'),
        Active: t('job_roles.fields.active'),
    }
})

const tableRows = computed(() =>
    jobRoles.value.map((role) => ({
        id: role.id,
        Name: role.name,
        Category: t(`job_roles.categories.${role.category}`),
        Active: role.active ? t('common.yes') : t('common.no'),
    }))
)

const onSearch = (value: string) => {
    if (searchTimeout.value) clearTimeout(searchTimeout.value)
    searchLoading.value = true
    searchTimeout.value = setTimeout(() => {
        searchQuery.value = value
        currentPage.value = 1
        searchLoading.value = false
        fetchJobRoles()
    }, 300)
}

const fetchJobRoles = async () => {
    loading.value = true
    try {
        const response = await getJobRoles(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            search: searchQuery.value || undefined,
        })
        jobRoles.value = response.data || []
        totalItems.value = response.totalCount || 0
        perPage.value = response.perPage || perPage.value
        currentPage.value = response.currentPage || currentPage.value
        totalPages.value = Math.ceil(totalItems.value / perPage.value) || 1
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, JOB_ROLES_ERROR_I18N_PREFIX) ||
                t('job_roles.main.toast_fetch_failed'),
            'error'
        )
        jobRoles.value = []
    } finally {
        loading.value = false
    }
}

const openDialog = (role?: JobRole) => {
    dialog.openDialog(JobRoleDialog, {
        isEditMode: !!role,
        loading: formLoading,
        initialData: role,
        onClose: () => dialog.closeDialog(),
        onSubmit: async (values: {
            name: string
            description?: string | null
            category: JobRole['category']
            active: boolean
        }) => {
            formLoading.value = true
            try {
                if (role) {
                    await updateJobRole(role.id, values, authStore)
                } else {
                    await createJobRole(values, authStore)
                }
                toast.showToast(t('common.success'), t('job_roles.main.toast_saved'), 'success')
                dialog.closeDialog()
                await fetchJobRoles()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, JOB_ROLES_ERROR_I18N_PREFIX) ||
                        t('job_roles.main.toast_save_failed'),
                    'error'
                )
            } finally {
                formLoading.value = false
            }
        },
    })
}

const openCreate = () => openDialog()
const openEdit = (row: JobRole) => {
    const role = jobRoles.value.find((r) => r.id === row.id)
    if (role) openDialog(role)
}

const confirmDelete = (row: JobRole) => {
    dialog.openDialog(ConfirmDialog, {
        message: t('job_roles.main.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteJobRole(row.id, authStore)
                toast.showToast(t('common.success'), t('job_roles.main.toast_deleted'), 'success')
                await fetchJobRoles()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, JOB_ROLES_ERROR_I18N_PREFIX) ||
                        t('job_roles.main.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialog.closeDialog()
            }
        },
        onCancel: () => dialog.closeDialog(),
    })
}

const handleNextPage = () => {
    if (currentPage.value < totalPages.value) {
        currentPage.value++
        fetchJobRoles()
    }
}

const handlePreviousPage = () => {
    if (currentPage.value > 1) {
        currentPage.value--
        fetchJobRoles()
    }
}

const handleSetPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
        fetchJobRoles()
    }
}

onMounted(fetchJobRoles)
</script>