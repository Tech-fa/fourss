<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs">
            <Can subject="sites" :actions="['update']">
                <AppButton
                    :href="`/admin/sites/${siteId}/edit`"
                    button-style="secondary"
                    test-id="edit-site-button"
                >
                    <i class="fa-solid fa-pen-to-square mr-2"></i>
                    {{ t('common.edit') }}
                </AppButton>
            </Can>
        </BreadCrums>

        <main class="p-4 sm:p-6 lg:p-8">
            <div v-if="loading" class="flex justify-center py-16">
                <Spinner width="10" />
            </div>
            <template v-else-if="site">
                <Tabs v-model="currentTab" :tabs="tabs" />
                <div v-if="currentTab === 0" class="bg-white rounded-lg border p-6 mt-4 space-y-4">
                    <h1 class="text-xl">{{ site.name }}</h1>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <p class="text-neutral-500">{{ t('sites.fields.code') }}</p>
                            <p>{{ site.code || t('sites.main.na') }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('sites.fields.type') }}</p>
                            <p>{{ t(`sites.types.${site.type}`) }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('sites.fields.time_zone') }}</p>
                            <p>{{ site.timeZone }}</p>
                        </div>
                        <div>
                            <p class="text-neutral-500">{{ t('sites.fields.is_main_office') }}</p>
                            <p>{{ site.isMainOffice ? t('common.yes') : t('common.no') }}</p>
                        </div>
                        <div class="md:col-span-2">
                            <p class="text-neutral-500">{{ t('sites.fields.address_line1') }}</p>
                            <p>
                                {{
                                    [site.addressLine1, site.city, site.province, site.postalCode]
                                        .filter(Boolean)
                                        .join(', ') || t('sites.main.na')
                                }}
                            </p>
                        </div>
                    </div>
                </div>

                <div v-else class="bg-white rounded-lg border p-6 mt-4">
                    <Table
                        :skip-padding="true"
                        :cols="areaColumns"
                        :column-labels="areaColumnLabels"
                        :rows="areaRows"
                        :entities="site.areas || []"
                        :page="1"
                        :total="(site.areas || []).length"
                        :per-page="(site.areas || []).length || 10"
                        :total-pages="1"
                        :loading="false"
                        :search-loading="false"
                        :search-placeholder="t('sites.areas.search_placeholder')"
                        :on-search="() => {}"
                        :on-next-page="noop"
                        :on-previous-page="noop"
                        :set-page="noop"
                        :on-success="reload"
                        :entity-name="t('sites.areas.entity_name')"
                        subject="sites"
                        :hide-view="() => true"
                        :on-edit="openEditArea"
                        :handle-delete="confirmDeleteArea"
                    >
                        <template #extra-search>
                            <Can subject="sites" :actions="['update']">
                                <AppButton buttonStyle="primary" test-id="add-area-button" @click="openCreateArea">
                                    <i class="fa-solid fa-plus mr-2"></i>
                                    {{ t('sites.areas.add_button') }}
                                </AppButton>
                            </Can>
                        </template>
                    </Table>
                </div>
            </template>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import AppButton from '@/components/AppButton.vue'
import Table from '@/components/Table.vue'
import Tabs from '@/components/Tabs.vue'
import Can from '@/components/Can.vue'
import Spinner from '@/components/Spinner.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import AreaDialog from './area-dialog.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { useDialog } from '@/stores/dialog'
import { formatApiErrorMessage } from '@/util/util'
import {
    createSiteArea,
    deleteSiteArea,
    getSite,
    SITES_ERROR_I18N_PREFIX,
    updateSiteArea,
    type Site,
    type SiteArea,
} from './endpoints'

const { t, locale } = useI18n()
const route = useRoute()
const authStore = useAuthStore()
const toast = useToast()
const dialog = useDialog()

const siteId = computed(() => route.params.id as string)
const site = ref<Site | null>(null)
const loading = ref(true)
const currentTab = ref(0)
const formLoading = ref(false)

const tabs = computed(() => [t('sites.view.tab_details'), t('sites.view.tab_areas')])

const crumbs = computed(() => [
    { name: t('nav.sites'), path: '/admin/sites', icon: 'fa-solid fa-building' },
    { name: site.value?.name || t('sites.view.breadcrumb'), path: '', icon: '' },
])

const areaColumns = ['Name', 'Description', 'Active']
const areaColumnLabels = computed(() => {
    void locale.value
    return {
        Name: t('common.Name'),
        Description: t('common.Description'),
        Active: t('sites.areas.col_active'),
    }
})

const areaRows = computed(() =>
    (site.value?.areas || []).map((area) => ({
        id: area.id,
        Name: area.name,
        Description: area.description || t('sites.main.na'),
        Active: area.active ? t('common.yes') : t('common.no'),
    }))
)

const noop = () => {}

const reload = async () => {
    loading.value = true
    try {
        site.value = await getSite(siteId.value, authStore)
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                t('sites.view.toast_load_failed'),
            'error'
        )
    } finally {
        loading.value = false
    }
}

const openAreaDialog = (area?: SiteArea) => {
    dialog.openDialog(AreaDialog, {
        isEditMode: !!area,
        loading: formLoading,
        initialData: area,
        onClose: () => dialog.closeDialog(),
        onSubmit: async (values: { name: string; description?: string | null; active: boolean }) => {
            formLoading.value = true
            try {
                if (area) {
                    await updateSiteArea(siteId.value, area.id, values, authStore)
                } else {
                    await createSiteArea(siteId.value, values, authStore)
                }
                toast.showToast(t('common.success'), t('sites.areas.toast_saved'), 'success')
                dialog.closeDialog()
                await reload()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                        t('sites.areas.toast_save_failed'),
                    'error'
                )
            } finally {
                formLoading.value = false
            }
        },
    })
}

const openCreateArea = () => openAreaDialog()
const openEditArea = (row: SiteArea) => {
    const area = (site.value?.areas || []).find((a) => a.id === row.id)
    if (area) openAreaDialog(area)
}

const confirmDeleteArea = (row: SiteArea) => {
    dialog.openDialog(ConfirmDialog, {
        message: t('sites.areas.delete_confirm'),
        onConfirm: async () => {
            try {
                await deleteSiteArea(siteId.value, row.id, authStore)
                toast.showToast(t('common.success'), t('sites.areas.toast_deleted'), 'success')
                await reload()
            } catch (error: unknown) {
                const err = error as { response?: { data?: unknown } }
                toast.showToast(
                    t('common.error'),
                    formatApiErrorMessage(err.response?.data, t, SITES_ERROR_I18N_PREFIX) ||
                        t('sites.areas.toast_delete_failed'),
                    'error'
                )
            } finally {
                dialog.closeDialog()
            }
        },
        onCancel: () => dialog.closeDialog(),
    })
}

onMounted(reload)
</script>