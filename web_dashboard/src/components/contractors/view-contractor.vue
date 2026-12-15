<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs">
            <Can v-if="contractor" subject="contractors" :actions="['update']">
                <IconTooltipButton
                    buttonStyle="secondary"
                    :href="`/operations/contractors/${contractor.id}/edit`"
                    test-id="contractor-edit-button"
                    :text="t('common.edit')"
                    iconClass="fa-solid fa-pen"
                />
            </Can>
        </BreadCrums>

        <main class="p-4 sm:p-6 lg:p-8">
            <div v-if="loading" class="flex justify-center py-16">
                <Spinner width="10" />
            </div>
            <template v-else-if="contractor">
                <div class="mb-4">
                    <h1 class="text-2xl" test-id="contractor-detail-title">{{ contractor.name }}</h1>
                    <p v-if="contractor.trade" class="text-neutral-600">{{ contractor.trade }}</p>
                </div>

                <Tabs v-model="currentTab" :tabs="tabs" :testIds="tabTestIds" />

                <div class="mt-6">
                    <div v-if="currentTab === 0" class="bg-white border rounded-lg p-6 space-y-4 text-sm">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p class="text-neutral-500">{{ t('contractors.form.legal_name') }}</p>
                                <p>{{ contractor.legalName || '—' }}</p>
                            </div>
                            <div>
                                <p class="text-neutral-500">{{ t('contractors.form.owner') }}</p>
                                <p>{{ ownerName }}</p>
                            </div>
                            <div>
                                <p class="text-neutral-500">{{ t('contractors.form.status') }}</p>
                                <p>{{ t(`contractors.status.${contractor.status}`) }}</p>
                            </div>
                            <div>
                                <p class="text-neutral-500">{{ t('contractors.form.prequalification_result') }}</p>
                                <p>
                                    {{ t(`contractors.prequalification_result.${contractor.prequalificationResult}`) }}
                                </p>
                            </div>
                        </div>
                    </div>

                    <ContactsTab
                        v-else-if="currentTab === 1"
                        :contractor-id="contractor.id"
                        :contacts="contractor.contacts || []"
                        @reload="loadContractor"
                    />

                    <CertificatesTab
                        v-else-if="currentTab === 2"
                        :contractor="contractor"
                        @reload="loadContractor"
                    />

                    <div v-else-if="currentTab === 3" class="bg-white border rounded-lg p-6 space-y-4">
                        <div class="space-y-2">
                            <label class="block text-sm font-medium">
                                {{ t('contractors.sites.label') }}
                            </label>
                            <SearcheableMultiSelect
                                v-model="selectedSites"
                                :results="siteOptions"
                                :display="(s?: SiteSummary) => s?.name || ''"
                                :placeholder="t('contractors.sites.placeholder')"
                                test-id="contractor-sites-select"
                            />
                        </div>
                        <Can subject="contractors" :actions="['update']">
                            <AppButton
                                buttonStyle="primary"
                                :loading="savingSites"
                                test-id="contractor-sites-save"
                                @click="saveSites"
                            >
                                {{ t('contractors.sites.save_button') }}
                            </AppButton>
                        </Can>
                        <ul class="list-disc pl-5 text-sm" test-id="contractor-sites-list">
                            <li v-for="site in contractor.sites || []" :key="site.id">
                                <a :href="`/admin/sites/${site.id}`" class="text-primary underline">
                                    {{ site.name }}
                                </a>
                            </li>
                            <li v-if="!contractor.sites?.length">{{ t('contractors.sites.empty') }}</li>
                        </ul>
                    </div>

                    <ClauseLinksPanel
                        v-else-if="currentTab === 4"
                        record-type="contractor"
                        :record-id="contractor.id"
                        :can-edit="
                            authStore.hasPermissions({
                                subject: 'evidence_links',
                                actions: ['create', 'delete'],
                            }) &&
                            authStore.hasPermissions({
                                subject: 'contractors',
                                actions: ['update'],
                            })
                        "
                        test-id="contractor-clause-links"
                    />
                </div>
            </template>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import IconTooltipButton from '@/components/IconTooltipButton.vue'
import Tabs from '@/components/Tabs.vue'
import Spinner from '@/components/Spinner.vue'
import AppButton from '@/components/AppButton.vue'
import SearcheableMultiSelect from '@/components/SearcheableMultiSelect.vue'
import ClauseLinksPanel from '@/components/evidence/ClauseLinksPanel.vue'
import ContactsTab from './contacts-tab.vue'
import CertificatesTab from './certificates-tab.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { getSiteOptions, type SiteSummary } from '@/components/sites/endpoints'
import {
    CONTRACTORS_ERROR_I18N_PREFIX,
    getContractor,
    setContractorSites,
    type Contractor,
} from './endpoints'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const contractor = ref<Contractor | null>(null)
const loading = ref(true)
const currentTab = ref(0)
const siteOptions = ref<SiteSummary[]>([])
const selectedSites = ref<SiteSummary[]>([])
const savingSites = ref(false)

const contractorId = computed(() => route.params.id as string)

const tabs = computed(() => [
    t('contractors.view.tab_details'),
    t('contractors.view.tab_contacts'),
    t('contractors.view.tab_certificates'),
    t('contractors.view.tab_sites'),
    t('contractors.view.tab_clauses'),
])

const tabTestIds = [
    'contractor-tab-details',
    'contractor-tab-contacts',
    'contractor-tab-certificates',
    'contractor-tab-sites',
    'contractor-tab-clauses',
]

const crumbs = computed(() => [
    {
        name: t('contractors.main.breadcrumb'),
        path: '/operations/contractors',
        icon: 'fa-solid fa-hard-hat',
    },
    { name: contractor.value?.name || t('contractors.view.title'), path: '', icon: '' },
])

const ownerName = computed(() => {
    if (!contractor.value?.owner) return '—'
    return (
        `${contractor.value.owner.fname || ''} ${contractor.value.owner.lname || ''}`.trim() || '—'
    )
})

const loadContractor = async () => {
    try {
        contractor.value = await getContractor(authStore, contractorId.value)
        selectedSites.value =
            contractor.value.sites?.map((s) => ({ id: s.id, name: s.name } as SiteSummary)) || []
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                t('contractors.view.toast_load_failed'),
            'error',
        )
        router.push('/operations/contractors')
    }
}

const saveSites = async () => {
    if (!contractor.value) return
    savingSites.value = true
    try {
        contractor.value = await setContractorSites(
            authStore,
            contractor.value.id,
            selectedSites.value.map((s) => s.id),
        )
        toast.showToast(t('common.success'), t('contractors.sites.toast_saved'), 'success')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(err.response?.data, t, CONTRACTORS_ERROR_I18N_PREFIX) ||
                t('contractors.sites.toast_save_failed'),
            'error',
        )
    } finally {
        savingSites.value = false
    }
}

watch(contractorId, () => {
    loadContractor()
})

onMounted(async () => {
    try {
        siteOptions.value = (await getSiteOptions(authStore)) || []
    } catch {
        siteOptions.value = []
    }
    await loadContractor()
    loading.value = false
})
</script>