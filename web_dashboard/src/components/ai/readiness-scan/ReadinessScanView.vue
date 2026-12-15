<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 sm:px-2 2xl:px-8 max-w-4xl space-y-4">
            <p v-if="loading">{{ t('common.loading') }}</p>
            <template v-else-if="scan">
                <header class="rounded border bg-white p-4">
                    <h1 class="text-xl font-semibold">{{ scan.title }}</h1>
                    <p class="text-sm text-neutral-600">{{ t('readiness_scan.view.status', { status: scan.status }) }}</p>
                    <p class="text-sm mt-2">
                        {{ t('readiness_scan.view.summary', {
                            pending: scan.findingsPending ?? 0,
                            accepted: scan.findingsAccepted ?? 0,
                            rejected: scan.findingsRejected ?? 0,
                            sources: scan.sourcesReadable ?? 0,
                        }) }}
                    </p>
                    <a
                        class="text-sm text-blue-700 underline mt-2 inline-block"
                        :href="`/check/gap-assessments/${scan.gapAssessmentId}`"
                    >
                        {{ t('readiness_scan.view.open_assessment') }}
                    </a>
                </header>
            </template>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import { useAuthStore } from '@/stores/auth'
import { getReadinessScan, listReadinessScans, type ReadinessScanDetail } from './endpoints'

const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()

const loading = ref(true)
const scan = ref<ReadinessScanDetail | null>(null)

const crumbs = computed(() => [
    { label: t('gap.main.title'), href: '/check/gap-assessments' },
    {
        label: t('readiness_scan.view.crumb'),
        href: route.fullPath,
    },
])

onMounted(async () => {
    const assessmentId = route.params.id as string
    const list = await listReadinessScans(authStore, { gapAssessmentId: assessmentId })
    const scanId = list[0]?.id
    scan.value = scanId ? await getReadinessScan(authStore, scanId) : null
    loading.value = false
})
</script>