<template>
    <Breadcrumb :crumbs="breadcrumbCrumbs" />
    <main id="main-content" class="p-6">
        <h1 class="text-xl font-semibold mb-6">{{ t('standardsCrosswalks.corEquivalency.title') }}</h1>
        <div v-if="loading" class="flex justify-center py-8"><Spinner width="3" /></div>
        <div v-else class="grid gap-4 md:grid-cols-2">
            <section
                v-for="slot in overview?.slots ?? []"
                :key="slot.kind"
                class="border border-neutral-200 rounded-lg p-4"
            >
                <h2 class="font-medium">
                    {{
                        slot.kind === 'iso_certificate'
                            ? t('standardsCrosswalks.corEquivalency.certificate_slot')
                            : t('standardsCrosswalks.corEquivalency.report_slot')
                    }}
                </h2>
                <p class="text-sm mt-2">{{ statusLabel(slot.status) }}</p>
                <p v-if="slot.document?.documentTitle" class="text-sm mt-1">{{ slot.document.documentTitle }}</p>
            </section>
        </div>
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Breadcrumb from '../breadCrums.vue'
import Spinner from '../Spinner.vue'
import { fetchCorEquivalency } from './endpoints'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const auth = useAuthStore()
const overview = ref<Awaited<ReturnType<typeof fetchCorEquivalency>> | null>(null)
const loading = ref(true)

const breadcrumbCrumbs = computed(() => [
    { name: t('nav.standards'), path: '/plan/standards' },
    { name: t('standardsCrosswalks.corEquivalency.title'), path: '/plan/standards/cor-equivalency' }
])

const statusLabel = (status: string) => {
    const map: Record<string, string> = {
        complete: t('standardsCrosswalks.corEquivalency.status_complete'),
        missing: t('standardsCrosswalks.corEquivalency.status_missing'),
        expired: t('standardsCrosswalks.corEquivalency.status_expired'),
        not_ontario: t('standardsCrosswalks.corEquivalency.status_not_ontario')
    }
    return map[status] ?? status
}

onMounted(async () => {
    overview.value = await fetchCorEquivalency(auth)
    loading.value = false
})
</script>