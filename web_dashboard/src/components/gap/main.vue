<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs">
            <div class="flex flex-wrap gap-2">
                <Can subject="gap_assessments" :actions="['create']">
                    <IconTooltipButton
                        buttonStyle="secondary"
                        href="/check/gap-assessments/add"
                        test-id="gap-add-button"
                        :text="t('gap.main.add_button')"
                        iconClass="fa-solid fa-plus"
                    />
                    <IconTooltipButton
                        v-if="aiStatus.readinessScan"
                        buttonStyle="secondary"
                        test-id="gap-readiness-scan-button"
                        :text="t('readiness_scan.main.start_button')"
                        iconClass="fa-solid fa-robot"
                        @click="readinessOpen = true"
                    />
                </Can>
                <Can subject="gap_templates" :actions="['read']">
                    <IconTooltipButton
                        buttonStyle="secondary"
                        href="/check/gap-assessments/templates"
                        test-id="gap-templates-link"
                        :text="t('gap.main.templates_link')"
                        iconClass="fa-solid fa-list-check"
                    />
                </Can>
            </div>
        </BreadCrums>

        <main class="pt-6 sm:px-2 2xl:px-8">
            <Table
                :skip-padding="true"
                :cols="columns"
                :column-labels="columnLabels"
                :rows="tableRows"
                :entities="assessments"
                :page="currentPage"
                :total="totalItems"
                :perPage="perPage"
                :totalPages="totalPages"
                :loading="loading"
                :search-loading="false"
                :search-placeholder="t('gap.main.search_placeholder')"
                :on-search="onSearch"
                :onNextPage="handleNextPage"
                :onPreviousPage="handlePreviousPage"
                :setPage="handleSetPage"
                :onSuccess="fetchAssessments"
                :entityName="t('gap.main.entity_name')"
                subject="gap_assessments"
                :handleDelete="handleDelete"
                :viewPath="viewPath"
            >
                <template #extra-search>
                    <span style="min-width: 180px">
                        <Select2
                            v-model="statusFilter"
                            :values="statusOptions"
                            :display="(o?: StatusOpt) => o?.label || ''"
                            :placeholder="t('gap.main.status_filter')"
                            test-id="gap-status-filter"
                        />
                    </span>
                </template>
            </Table>
        </main>
        <StartReadinessScanDialog :open="readinessOpen" @close="readinessOpen = false" />
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import Table from '../Table.vue'
import Can from '../Can.vue'
import IconTooltipButton from '../IconTooltipButton.vue'
import Select2 from '../Select2.vue'
import StartReadinessScanDialog from '@/components/ai/readiness-scan/StartReadinessScanDialog.vue'
import { useAiStatusStore } from '@/components/ai/store/useAiStatus'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    deleteGapAssessment,
    GAP_ERROR_I18N_PREFIX,
    gapApiErrorBody,
    listGapAssessments,
    type GapAssessment,
    type GapAssessmentStatus,
} from './endpoints'

type StatusOpt = { id: GapAssessmentStatus | ''; label: string }

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const aiStatus = useAiStatusStore()
const readinessOpen = ref(false)
const toast = useToast()

const assessments = ref<GapAssessment[]>([])
const loading = ref(true)
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const perPage = ref(10)
const statusFilter = ref<StatusOpt | null>(null)

const statusOptions = computed<StatusOpt[]>(() => [
    { id: '', label: t('gap.main.all_statuses') },
    { id: 'draft', label: t('gap.status.draft') },
    { id: 'in_progress', label: t('gap.status.in_progress') },
    { id: 'completed', label: t('gap.status.completed') },
])

const crumbs = computed(() => [{ label: t('gap.main.breadcrumb'), path: '/check/gap-assessments' }])

const columns = ['title', 'status', 'teamId']
const columnLabels = computed(() => ({
    title: t('gap.main.col_title'),
    status: t('gap.main.col_status'),
    teamId: t('gap.main.col_team'),
}))

const tableRows = computed(() =>
    assessments.value.map((a) => ({
        id: a.id,
        title: a.title,
        status: t(`gap.status.${a.status}`),
        teamId: String(a.teamId),
    })),
)

function viewPath(row: { id: string }) {
    return `/check/gap-assessments/${row.id}`
}

async function fetchAssessments() {
    loading.value = true
    try {
        const res = await listGapAssessments(authStore, {
            page: currentPage.value,
            perPage: perPage.value,
            status: statusFilter.value?.id || undefined,
        })
        assessments.value = res.data
        totalItems.value = res.total
        currentPage.value = res.currentPage
        perPage.value = res.perPage
        totalPages.value = Math.max(1, Math.ceil(res.total / res.perPage))
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.main.toast_fetch_failed'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

function onSearch(q: string) {
    searchQuery.value = q
    currentPage.value = 1
    fetchAssessments()
}

function handleNextPage() {
    if (currentPage.value < totalPages.value) {
        currentPage.value += 1
        fetchAssessments()
    }
}

function handlePreviousPage() {
    if (currentPage.value > 1) {
        currentPage.value -= 1
        fetchAssessments()
    }
}

function handleSetPage(p: number) {
    currentPage.value = p
    fetchAssessments()
}

async function handleDelete(id: string) {
    try {
        await deleteGapAssessment(authStore, id)
        toast.showToast(t("common.success"), t('gap.main.toast_deleted'), "success")
        await fetchAssessments()
    } catch (e) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(gapApiErrorBody(e), t, GAP_ERROR_I18N_PREFIX) || t('gap.main.toast_delete_failed'),
            'error',
        )
    }
}

watch(statusFilter, () => {
    currentPage.value = 1
    fetchAssessments()
})

onMounted(() => {
    void aiStatus.fetchStatus()
    void fetchAssessments()
})
</script>