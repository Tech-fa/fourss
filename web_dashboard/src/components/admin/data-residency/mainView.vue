<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="mx-auto max-w-5xl space-y-4 px-6 py-8">
            <div>
                <h1 class="text-lg font-semibold text-neutral-900">{{ t('dataResidency.title') }}</h1>
                <p class="text-sm text-neutral-600">{{ t('dataResidency.subtitle') }}</p>
            </div>
            <Can subject="data_residency" :actions="['read']" showIfNoPermission>
                <p v-if="loading" class="text-sm text-neutral-500">{{ t('dataResidency.loading') }}</p>
                <p v-else-if="error" class="text-sm text-red-600">{{ error }}</p>
                <div v-else-if="report" class="space-y-4">
                    <section
                        class="rounded-lg border p-4"
                        :class="statusClass"
                        aria-label="Residency status"
                        test-id="data-residency-status"
                    >
                        <h2 class="text-sm font-medium">{{ t('dataResidency.status_heading') }}</h2>
                        <p class="text-base font-semibold">{{ t(`dataResidency.status.${report.status}`) }}</p>
                        <ul v-if="report.reasons.length" class="mt-2 list-disc ps-5 text-sm">
                            <li v-for="reason in report.reasons" :key="reason">
                                {{ t(`dataResidency.reasons.${reason}`) }}
                            </li>
                        </ul>
                    </section>
                    <section class="rounded-lg border border-neutral-200 bg-white p-4 text-sm">
                        <h2 class="mb-2 font-medium">{{ t('dataResidency.hosting_heading') }}</h2>
                        <dl class="grid gap-1 sm:grid-cols-2">
                            <dt>{{ t('dataResidency.hosting_region') }}</dt>
                            <dd>{{ report.hostingRegion ?? '—' }}</dd>
                            <dt>{{ t('dataResidency.hosting_country') }}</dt>
                            <dd>{{ report.hostingCountry ?? '—' }}</dd>
                        </dl>
                    </section>
                    <section class="rounded-lg border border-neutral-200 bg-white p-4 text-sm">
                        <h2 class="mb-2 font-medium">{{ t('dataResidency.storage_heading') }}</h2>
                        <ul class="space-y-1">
                            <li>{{ t('dataResidency.db', { host: report.storage.databaseHost }) }}</li>
                            <li>{{ t('dataResidency.redis', { host: report.storage.redisHost }) }}</li>
                            <li>{{ t('dataResidency.rabbit', { host: report.storage.rabbitHost }) }}</li>
                            <li>{{ t('dataResidency.files', { dir: report.storage.fileStorageDirectory }) }}</li>
                        </ul>
                    </section>
                    <section class="rounded-lg border border-neutral-200 bg-white p-4 text-sm">
                        <h2 class="mb-2 font-medium">{{ t('dataResidency.flows_heading') }}</h2>
                        <p>{{ t('dataResidency.email_transport', { transport: report.email.transport, country: report.email.country ?? '—' }) }}</p>
                        <p>{{ t('dataResidency.email_minimal', { value: report.email.minimalBodies }) }}</p>
                        <p v-if="report.integrations.enabledWithOutbound">
                            {{ t('dataResidency.integrations_flow', { count: report.integrations.enabledWithOutbound, hosts: report.integrations.destinationHosts.join(', ') }) }}
                        </p>
                        <p v-if="report.playground.outboundFetchEnabled">
                            {{ t('dataResidency.playground_flow', { hosts: report.playground.destinationHosts.join(', ') }) }}
                        </p>
                        <p>{{ t('dataResidency.ai_ack', { value: report.ai.crossBorderAcknowledged }) }}</p>
                        <ul v-if="report.warnings.length" class="mt-2 list-disc ps-5 text-amber-800">
                            <li v-for="warning in report.warnings" :key="warning">{{ warning }}</li>
                        </ul>
                    </section>
                </div>
            </Can>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { fetchDataResidencyReport, type DataResidencyReport } from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()

const crumbs = computed(() => [
    {
        name: t('dataResidency.title'),
        path: '/admin/data-residency',
        icon: 'fa-solid fa-map-location-dot text-neutral-700 text-2xl',
    },
])

const loading = ref(true)
const error = ref<string | null>(null)
const report = ref<DataResidencyReport | null>(null)

const statusClass = computed(() => {
    if (!report.value) return 'border-neutral-200 bg-white'
    if (report.value.status === 'compliant') return 'border-green-200 bg-green-50'
    if (report.value.status === 'not_compliant') return 'border-red-200 bg-red-50'
    return 'border-neutral-200 bg-white'
})

onMounted(async () => {
    try {
        report.value = await fetchDataResidencyReport(auth)
    } catch (e) {
        error.value = e instanceof Error ? e.message : String(e)
    } finally {
        loading.value = false
    }
})
</script>