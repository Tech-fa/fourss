<template>
    <BreadCrums :crumbs="crumbs" />
    <main id="main-content" class="p-6 space-y-4">
        <div class="flex flex-wrap items-center gap-3">
            <label class="text-sm text-neutral-700">
                {{ t('psychosocial_surveys.results.group_by') }}
                <select
                    v-model="groupBy"
                    name="groupBy"
                    class="ml-2 rounded-md border border-neutral-300 px-2 py-1 text-sm"
                    @change="load"
                >
                    <option value="team">{{ t('psychosocial_surveys.results.by_team') }}</option>
                    <option value="site">{{ t('psychosocial_surveys.results.by_site') }}</option>
                </select>
            </label>
        </div>
        <p v-if="loading" class="text-sm text-neutral-500">{{ t('common.loading') }}</p>
        <p v-else-if="suppressed" class="text-sm text-amber-700">
            {{ t('psychosocial_surveys.results.suppressed') }}
        </p>
        <div v-for="(group, gi) in groups" :key="gi" class="rounded-lg border border-neutral-200 bg-white p-4">
            <h2 class="text-sm font-semibold text-neutral-800">
                {{ groupLabel(group) }}
            </h2>
            <p v-if="group.suppressed" class="mt-2 text-sm text-neutral-500">
                {{ t('psychosocial_surveys.results.group_suppressed') }}
            </p>
            <ul v-else class="mt-3 space-y-2">
                <li
                    v-for="dim in group.dimensions || []"
                    :key="dim.dimensionId"
                    class="flex justify-between text-sm"
                >
                    <span>{{ dim.name }}</span>
                    <span>{{ dim.index != null ? dim.index : '—' }}</span>
                </li>
            </ul>
        </div>
    </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BreadCrums from '@/components/breadCrums.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX,
    getPsySurveyResults,
    type PsyResultsPayload,
} from './endpoints'
import { PSYCHOSOCIAL_SURVEYS_LIST_PATH, psychosocialSurveyResultsPath } from './routes'

const { t } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const toast = useToast()

const surveyId = computed(() => route.params.id as string)
const loading = ref(false)
const groupBy = ref<'site' | 'team'>('team')
const payload = ref<PsyResultsPayload | null>(null)

const crumbs = computed(() => [
    {
        name: t('psychosocial_surveys.surveys.title'),
        path: PSYCHOSOCIAL_SURVEYS_LIST_PATH,
        icon: 'fa-solid fa-comments',
    },
    {
        name: t('psychosocial_surveys.results.title'),
        path: psychosocialSurveyResultsPath(surveyId.value),
        icon: 'fa-solid fa-chart-simple',
    },
])

const suppressed = computed(() => payload.value?.suppressed === true)
const groups = computed(() => payload.value?.groups || [])

function groupLabel(group: PsyResultsPayload['groups'][number]) {
    const g = group.group
    if (g.kind === 'team') {
        return t('psychosocial_surveys.results.team_group', { id: g.teamId ?? '—' })
    }
    return t('psychosocial_surveys.results.site_group', { id: g.siteId ?? '—' })
}

async function load() {
    loading.value = true
    try {
        payload.value = await getPsySurveyResults(surveyId.value, groupBy.value, auth)
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.results.load_error'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

onMounted(load)
</script>