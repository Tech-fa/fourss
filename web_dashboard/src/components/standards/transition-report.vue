<template>
    <Breadcrumb :crumbs="breadcrumbCrumbs" />
    <main id="main-content" class="p-6">
        <h1 class="text-xl font-semibold mb-4">{{ t('standardsCrosswalks.transitions.report_title') }}</h1>
        <form name="transition-report-form" class="flex flex-wrap gap-4 items-end mb-6" @submit.prevent="load">
            <label class="text-sm block">
                {{ t('standardsCrosswalks.transitions.from_version_label') }}
                <select
                    v-model="fromVersionId"
                    name="fromVersionId"
                    class="mt-1 block border rounded px-2 py-1"
                    :aria-label="t('standardsCrosswalks.transitions.from_version_label')"
                >
                    <option value="" />
                    <option v-for="v in versionOptions" :key="v.id" :value="v.id">{{ v.label }}</option>
                </select>
            </label>
            <label class="text-sm block">
                {{ t('standardsCrosswalks.transitions.to_version_label') }}
                <select
                    v-model="toVersionId"
                    name="toVersionId"
                    class="mt-1 block border rounded px-2 py-1"
                    :aria-label="t('standardsCrosswalks.transitions.to_version_label')"
                >
                    <option value="" />
                    <option v-for="v in versionOptions" :key="'t-' + v.id" :value="v.id">{{ v.label }}</option>
                </select>
            </label>
            <AppButton buttonStyle="primary" type="submit">{{ t('standardsCrosswalks.transitions.load_report') }}</AppButton>
            <AppButton
                v-if="report"
                buttonStyle="secondary"
                type="button"
                :href="exportHref"
            >
                {{ t('standardsCrosswalks.transitions.export_button') }}
            </AppButton>
            <AppButton
                v-if="report"
                buttonStyle="primary"
                type="button"
                @click="createPlan"
            >
                {{ t('standardsCrosswalks.transitions.create_plan') }}
            </AppButton>
        </form>
        <div v-if="loading" class="flex justify-center py-8"><Spinner width="3" /></div>
        <table v-else-if="report" class="w-full text-sm border border-neutral-200">
            <thead class="bg-neutral-50">
                <tr>
                    <th class="p-2 text-left">{{ t('standardsCrosswalks.transitions.classification') }}</th>
                    <th class="p-2 text-left">#</th>
                    <th class="p-2 text-left">{{ t('standardsCrosswalks.transitions.references') }}</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="row in report.rows" :key="row.clauseId" class="border-t">
                    <td class="p-2">{{ row.classification }}</td>
                    <td class="p-2">{{ row.number }} {{ row.title }}</td>
                    <td class="p-2">{{ JSON.stringify(row.referenceCounts) }}</td>
                </tr>
            </tbody>
        </table>
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import Breadcrumb from '../breadCrums.vue'
import AppButton from '../AppButton.vue'
import Spinner from '../Spinner.vue'
import {
    createTransitionPlan,
    fetchStandardsLibrary,
    fetchTransitionReport,
    type TransitionReport
} from './endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()
const router = useRouter()

const fromVersionId = ref('')
const toVersionId = ref('')
const versionOptions = ref<{ id: string; label: string }[]>([])
const report = ref<TransitionReport | null>(null)
const loading = ref(false)

const breadcrumbCrumbs = computed(() => [
    { name: t('nav.standards'), path: '/plan/standards' },
    { name: t('standardsCrosswalks.transitions.title'), path: '/plan/standards/transitions' }
])

const exportHref = computed(() => {
    if (!report.value) return '#'
    const params = new URLSearchParams({ fromVersionId: report.value.fromVersionId, format: 'xlsx' })
    return `/api/standards/versions/${encodeURIComponent(report.value.toVersionId)}/transition/export?${params}`
})

onMounted(async () => {
    const library = await fetchStandardsLibrary(auth)
    versionOptions.value = library.flatMap((s) =>
        s.versions.map((v) => ({ id: v.id, label: `${s.name} — ${v.label}` }))
    )
})

const load = async () => {
    if (!fromVersionId.value || !toVersionId.value) return
    loading.value = true
    try {
        report.value = await fetchTransitionReport(fromVersionId.value, toVersionId.value, auth)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.crosswalk')
        toast.showToast(t('common.error'), raw, 'error')
    } finally {
        loading.value = false
    }
}

const createPlan = async () => {
    if (!fromVersionId.value || !toVersionId.value) return
    try {
        const plan = await createTransitionPlan(fromVersionId.value, toVersionId.value, auth)
        await router.push(`/plan/standards/transitions/${plan.id}`)
    } catch (error: any) {
        const raw = formatApiErrorMessage(error.response?.data, t, 'errors.crosswalk')
        toast.showToast(t('common.error'), raw, 'error')
    }
}
</script>