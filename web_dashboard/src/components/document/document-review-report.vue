<template>
    <div id="main-container" class="min-h-screen bg-neutral-50">
        <Breadcrumb
            :crumbs="[
                { name: t('document.main.breadcrumb'), path: '/plan/documents', icon: 'fa-solid fa-file-lines' },
                {
                    name: t('document.review.report.title'),
                    path: '/plan/documents/review-report',
                    icon: 'fa-solid fa-calendar-check',
                },
            ]"
        />
        <main id="main-content" class="p-6 space-y-6">
            <div class="flex flex-wrap gap-4 items-end">
                <div class="min-w-[200px] flex-1" test-id="review-report-owner-filter">
                    <label class="block text-sm text-neutral-600 mb-1">{{
                        t('document.review.report.filter_owner')
                    }}</label>
                    <SearcheableApiSelect2
                        v-model="selectedOwner"
                        :results="ownerResults"
                        :display="(u: OwnerRow) => u.name"
                        :change-query="searchOwners"
                        :placeholder="t('document.review.report.filter_owner_all')"
                    />
                </div>
                <div class="min-w-[200px] flex-1" test-id="review-report-site-filter">
                    <label class="block text-sm text-neutral-600 mb-1">{{
                        t('document.review.report.filter_site')
                    }}</label>
                    <Select2
                        v-model="selectedSite"
                        :values="siteOptions"
                        :display="(s: SiteRow) => s.name"
                        :placeholder="t('document.review.report.filter_site_all')"
                    />
                </div>
                <label class="flex items-center gap-2 text-sm pb-2">
                    <input v-model="ohsaOnly" type="checkbox" test-id="review-report-ohsa-only" />
                    {{ t('document.review.report.ohsa_only') }}
                </label>
                <AppButton button-style="secondary" type="button" test-id="review-report-refresh" @click="loadReport">
                    {{ t('document.review.report.refresh') }}
                </AppButton>
            </div>

            <div v-if="loading" class="flex justify-center py-16">
                <Spinner width="6" />
            </div>
            <template v-else-if="report">
                <section
                    v-for="section in bucketSections"
                    :key="section.key"
                    class="bg-white border border-neutral-200 rounded-lg p-4 space-y-4"
                    :test-id="`review-report-bucket-${section.key}`"
                >
                    <h2 class="text-lg font-semibold">{{ section.title }}</h2>
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                            <h3 class="text-sm font-medium text-neutral-700 mb-2">
                                {{ t('document.review.report.by_owner') }}
                            </h3>
                            <ul class="space-y-1 text-sm">
                                <li
                                    v-for="row in report[section.key].byOwner"
                                    :key="`owner-${section.key}-${row.id}`"
                                    class="flex justify-between"
                                >
                                    <span>{{ row.name }}</span>
                                    <span class="font-medium">{{ row.count }}</span>
                                </li>
                                <li
                                    v-if="!report[section.key].byOwner.length"
                                    class="text-neutral-500"
                                >
                                    {{ t('document.review.report.empty') }}
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h3 class="text-sm font-medium text-neutral-700 mb-2">
                                {{ t('document.review.report.by_site') }}
                            </h3>
                            <ul class="space-y-1 text-sm">
                                <li
                                    v-for="row in report[section.key].bySite"
                                    :key="`site-${section.key}-${row.id}`"
                                    class="flex justify-between"
                                >
                                    <span>{{ row.name }}</span>
                                    <span class="font-medium">{{ row.count }}</span>
                                </li>
                                <li
                                    v-if="!report[section.key].bySite.length"
                                    class="text-neutral-500"
                                >
                                    {{ t('document.review.report.empty') }}
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>
            </template>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Breadcrumb from '@/components/breadCrums.vue'
import Select2 from '@/components/Select2.vue'
import SearcheableApiSelect2 from '@/components/SearcheableApiSelect2.vue'
import Spinner from '@/components/Spinner.vue'
import { getUsersWithPermissions } from '@/components/common/endpoints'
import { getSites, type Site } from '@/components/sites/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import type { DocumentReviewReport } from '@/util/interfaces'
import { formatApiErrorMessage } from '@/util/util'
import {
    DOCUMENT_REVIEW_ERROR_I18N_PREFIX,
    getDocumentReviewReport,
} from './endpoints'

type OwnerRow = { id: string; name: string }
type SiteRow = { id: string; name: string }

const { t } = useI18n()
const authStore = useAuthStore()
const toast = useToast()

const loading = ref(false)
const report = ref<DocumentReviewReport | null>(null)
const ownerResults = ref<OwnerRow[]>([])
const selectedOwner = ref<OwnerRow | null>(null)
const siteOptions = ref<SiteRow[]>([])
const selectedSite = ref<SiteRow | null>(null)
const ohsaOnly = ref(false)

const bucketSections = computed(() => [
    { key: 'overdue' as const, title: t('document.review.report.bucket_overdue') },
    { key: 'days0to30' as const, title: t('document.review.report.bucket_0_30') },
    { key: 'days31to60' as const, title: t('document.review.report.bucket_31_60') },
    { key: 'days61to90' as const, title: t('document.review.report.bucket_61_90') },
    { key: 'days91to180' as const, title: t('document.review.report.bucket_91_180') },
])

const searchOwners = async (query: string) => {
    const users = await getUsersWithPermissions('documents', authStore)
    ownerResults.value = users
        .filter((u) => {
            const name = `${u.fname || ''} ${u.lname || ''}`.trim() || u.email || ''
            return !query.trim() || name.toLowerCase().includes(query.toLowerCase())
        })
        .map((u) => ({
            id: u.id,
            name: `${u.fname || ''} ${u.lname || ''}`.trim() || u.email || u.id,
        }))
}

const loadSites = async () => {
    const res = await getSites(authStore, { perPage: 200, activeAt: Date.now() })
    siteOptions.value = [
        { id: '', name: t('document.review.report.filter_site_all') },
        ...res.data.map((s: Site) => ({ id: s.id, name: s.name })),
    ]
    selectedSite.value = siteOptions.value[0]
}

const loadReport = async () => {
    loading.value = true
    try {
        report.value = await getDocumentReviewReport(
            {
                ownerId: selectedOwner.value?.id || undefined,
                siteId: selectedSite.value?.id || undefined,
                ohsaOnly: ohsaOnly.value,
            },
            authStore,
        )
    } catch (e: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(e?.response?.data, t, DOCUMENT_REVIEW_ERROR_I18N_PREFIX) ||
                t('document.review.report.load_failed'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

watch([selectedOwner, selectedSite, ohsaOnly], () => {
    void loadReport()
})

onMounted(async () => {
    await loadSites()
    await searchOwners('')
    await loadReport()
})
</script>