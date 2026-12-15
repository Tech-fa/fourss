<template>
    <BreadCrums :crumbs="crumbs">
        <Can subject="psychosocial_surveys" :actions="['create']">
            <AppButton
                button-style="primary"
                class="flex items-center gap-2"
                :href="`${PSYCHOSOCIAL_SURVEYS_LIST_PATH}/new`"
                test-id="psy-survey-create"
            >
                <i class="fa-solid fa-plus" aria-hidden="true"></i>
                {{ t('psychosocial_surveys.surveys.create') }}
            </AppButton>
        </Can>
    </BreadCrums>
    <main id="main-content" class="p-6 space-y-4">
        <div class="flex flex-wrap gap-3">
            <AppButton
                button-style="secondary"
                :href="PSYCHOSOCIAL_TEMPLATES_PATH"
                test-id="psy-templates-link"
            >
                {{ t('psychosocial_surveys.templates.title') }}
            </AppButton>
        </div>
        <p v-if="loading" class="text-sm text-neutral-500">{{ t('common.loading') }}</p>
        <p v-else-if="!rows.length" class="text-sm text-neutral-500">
            {{ t('psychosocial_surveys.surveys.empty') }}
        </p>
        <Table
            v-else
            :cols="columns"
            :column-labels="columnLabels"
            :rows="tableRows"
            :entities="rows"
            :page="1"
            :total="rows.length"
            :per-page="Math.max(rows.length, 1)"
            :total-pages="1"
            :entity-name="t('psychosocial_surveys.surveys.entity')"
            :loading="loading"
            subject="psychosocial_surveys"
            :hide-edit="hideEdit"
            :edit-path="editPath"
            :view-path="resultsPath"
            :handle-delete="canDelete"
            :on-success="load"
            :on-next-page="noop"
            :on-previous-page="noop"
            :set-page="noop"
            skip-padding
        />
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BreadCrums from '@/components/breadCrums.vue'
import Table from '@/components/Table.vue'
import AppButton from '@/components/AppButton.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX,
    deletePsySurvey,
    listPsySurveys,
    type PsySurvey,
} from './endpoints'
import {
    PSYCHOSOCIAL_SURVEYS_LIST_PATH,
    PSYCHOSOCIAL_TEMPLATES_PATH,
    psychosocialSurveyEditPath,
    psychosocialSurveyResultsPath,
} from './routes'

const { t, te } = useI18n()
const auth = useAuthStore()
const toast = useToast()
const rows = ref<PsySurvey[]>([])
const loading = ref(false)

const crumbs = computed(() => [
    {
        name: t('psychosocial_surveys.surveys.title'),
        path: PSYCHOSOCIAL_SURVEYS_LIST_PATH,
        icon: 'fa-solid fa-comments',
    },
])

const columns = ['Title', 'Status', 'Opens', 'Closes']
const columnLabels = computed(() => ({
    Title: t('psychosocial_surveys.surveys.col_title'),
    Status: t('psychosocial_surveys.surveys.col_status'),
    Opens: t('psychosocial_surveys.surveys.col_opens'),
    Closes: t('psychosocial_surveys.surveys.col_closes'),
}))

function formatStatus(status: string) {
    const key = `psychosocial_surveys.status.${status}`
    return te(key) ? t(key) : status
}

function formatDate(ms: number) {
    if (!ms) return ''
    return new Date(ms).toLocaleDateString()
}

const tableRows = computed(() =>
    rows.value.map((row) => ({
        id: row.id,
        Title: row.title,
        Status: formatStatus(row.status),
        Opens: formatDate(row.opensAt),
        Closes: formatDate(row.closesAt),
    })),
)

function noop() {}

function hideEdit(row: PsySurvey) {
    return row.status !== 'draft'
}

function editPath(row: { id: string }) {
    return psychosocialSurveyEditPath(row.id)
}

function resultsPath(row: { id: string }) {
    return psychosocialSurveyResultsPath(row.id)
}

function canDelete(row: PsySurvey) {
    if (row.status !== 'draft') return Promise.resolve(false)
    return deletePsySurvey(row.id, auth).then(() => true)
}

async function load() {
    loading.value = true
    try {
        rows.value = await listPsySurveys(auth)
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.surveys.load_error'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

onMounted(load)
</script>