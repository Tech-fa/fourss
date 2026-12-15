<template>
    <main id="main-content" class="pt-6 sm:px-2 2xl:px-8">
        <h1 class="text-2xl mb-2">{{ t('consultation.report.title') }}</h1>
        <p class="text-neutral-600 mb-6">{{ t('consultation.report.subtitle') }}</p>

        <form
            name="consultation-report-filters"
            aria-label="Participation report filters"
            class="flex flex-wrap gap-4 mb-6 items-end"
            @submit.prevent="load"
        >
            <div>
                <label class="block text-sm mb-1" for="report-from">{{ t('consultation.report.from') }}</label>
                <AppInput id="report-from" v-model="fromDate" name="from" type="date" hide-icon test-id="report-from" />
            </div>
            <div>
                <label class="block text-sm mb-1" for="report-to">{{ t('consultation.report.to') }}</label>
                <AppInput id="report-to" v-model="toDate" name="to" type="date" hide-icon test-id="report-to" />
            </div>
            <div style="min-width: 200px">
                <label class="block text-sm mb-1">{{ t('consultation.report.site') }}</label>
                <Select2
                    v-model="siteOption"
                    :values="siteOptions"
                    :display="(s: SiteOption) => s.label"
                    :placeholder="t('consultation.report.allSites')"
                    test-id="report-site"
                />
            </div>
            <AppButton type="submit" buttonStyle="primary" :loading="loading" test-id="report-run">
                {{ t('consultation.report.run') }}
            </AppButton>
        </form>

        <div v-if="report" class="overflow-x-auto">
            <table class="min-w-full border border-neutral-200 text-sm" test-id="participation-report-table">
                <thead class="bg-neutral-50">
                    <tr>
                        <th class="p-3 text-start">{{ t('consultation.report.colType') }}</th>
                        <th class="p-3 text-start">{{ t('consultation.report.colTotal') }}</th>
                        <th class="p-3 text-start">{{ t('consultation.report.colWithParticipation') }}</th>
                        <th class="p-3 text-start">{{ t('consultation.report.colPercent') }}</th>
                        <th class="p-3 text-start">{{ t('consultation.report.colMissing') }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row in report.rows" :key="row.recordType" class="border-t border-neutral-200">
                        <td class="p-3">{{ t(row.labelKey) }}</td>
                        <td class="p-3">{{ row.totalInPeriod }}</td>
                        <td class="p-3">{{ row.withWorkerParticipation }}</td>
                        <td class="p-3">
                            {{
                                row.participationPercent != null
                                    ? `${row.participationPercent.toFixed(1)}%`
                                    : '—'
                            }}
                        </td>
                        <td class="p-3">
                            <ul v-if="row.withoutParticipation.length" class="list-disc ps-5">
                                <li v-for="item in row.withoutParticipation" :key="item.id">
                                    <a :href="item.link" class="text-primary hover:underline">
                                        {{ item.title || item.id }}
                                    </a>
                                </li>
                            </ul>
                            <span v-else>{{ t('consultation.report.noneMissing') }}</span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '../AppButton.vue'
import AppInput from '../AppInput.vue'
import Select2 from '../Select2.vue'
import { fetchParticipationReport, type ParticipationReport } from './endpoints'
import { getSiteOptions } from '@/components/sites/endpoints'
import { useAuthStore } from '@/stores/auth'

type SiteOption = { value: string | null; label: string }

const { t } = useI18n()
const authStore = useAuthStore()
const loading = ref(false)
const report = ref<ParticipationReport | null>(null)
const siteOptions = ref<SiteOption[]>([{ value: null, label: t('consultation.report.allSites') }])
const siteOption = ref<SiteOption | null>(siteOptions.value[0])

const toDate = ref(new Date().toISOString().slice(0, 10))
const fromDate = ref(
    new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
)

async function load() {
    loading.value = true
    try {
        const from = new Date(fromDate.value).getTime()
        const to = new Date(toDate.value).getTime() + 24 * 60 * 60 * 1000 - 1
        const res = await fetchParticipationReport(
            authStore,
            from,
            to,
            siteOption.value?.value ?? null
        )
        report.value = res
    } finally {
        loading.value = false
    }
}

onMounted(async () => {
    const sites = await getSiteOptions(authStore)
    siteOptions.value = [
        { value: null, label: t('consultation.report.allSites') },
        ...sites.map((s) => ({ value: s.id, label: s.name || s.id }))
    ]
    siteOption.value = siteOptions.value[0]
    await load()
})
</script>