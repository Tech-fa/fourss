<template>
    <div class="min-h-screen">
        <BreadCrums :crumbs="crumbs" />
        <main class="pt-6 px-4 max-w-2xl">
            <form name="psy-survey-form" class="bg-white border border-neutral-200 rounded-lg p-6 space-y-4" @submit.prevent="save">
                <div>
                    <label class="block text-sm font-medium text-neutral-700" for="psy-title">
                        {{ t('psychosocial_surveys.form.title_label') }}
                    </label>
                    <input
                        id="psy-title"
                        v-model="title"
                        type="text"
                        required
                        class="mt-1 w-full rounded border-neutral-300"
                    />
                </div>
                <div>
                    <label class="block text-sm font-medium text-neutral-700" for="psy-template">
                        {{ t('psychosocial_surveys.form.template_label') }}
                    </label>
                    <Select2
                        id="psy-template"
                        v-model="selectedTemplate"
                        :values="templateOptions"
                        :display="(o: TemplateOpt) => o.name"
                        :placeholder="t('psychosocial_surveys.form.template_placeholder')"
                        test-id="psy-survey-template"
                    />
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-neutral-700" for="psy-opens">
                            {{ t('psychosocial_surveys.form.opens_label') }}
                        </label>
                        <input id="psy-opens" v-model="opensAt" type="datetime-local" class="mt-1 w-full rounded border-neutral-300" />
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-neutral-700" for="psy-closes">
                            {{ t('psychosocial_surveys.form.closes_label') }}
                        </label>
                        <input id="psy-closes" v-model="closesAt" type="datetime-local" class="mt-1 w-full rounded border-neutral-300" />
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-neutral-700" for="psy-min-group">
                        {{ t('psychosocial_surveys.form.min_group_label') }}
                    </label>
                    <input
                        id="psy-min-group"
                        v-model.number="minGroupSize"
                        type="number"
                        min="3"
                        max="20"
                        class="mt-1 w-full rounded border-neutral-300"
                    />
                </div>
                <div>
                    <label class="block text-sm font-medium text-neutral-700">
                        {{ t('psychosocial_surveys.form.teams_label') }}
                    </label>
                    <SearcheableApiMultiSelect
                        v-model="selectedTeams"
                        :results="teamResults"
                        :display="(o: TeamOpt) => o.name"
                        :change-query="onTeamQuery"
                        :placeholder="t('psychosocial_surveys.form.teams_placeholder')"
                    />
                </div>
                <div>
                    <label class="block text-sm font-medium text-neutral-700" for="psy-site-ids">
                        {{ t('psychosocial_surveys.form.site_ids_label') }}
                    </label>
                    <input
                        id="psy-site-ids"
                        v-model="siteIdsText"
                        type="text"
                        class="mt-1 w-full rounded border-neutral-300"
                        :placeholder="t('psychosocial_surveys.form.site_ids_placeholder')"
                    />
                </div>
                <AppButton type="submit" button-style="primary" :disabled="saving" :aria-label="t('common.save')">
                    {{ t('common.save') }}
                </AppButton>
            </form>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BreadCrums from '../breadCrums.vue'
import Select2 from '../Select2.vue'
import SearcheableApiMultiSelect from '../SearcheableApiMultiSelect.vue'
import AppButton from '../AppButton.vue'
import { getOrgUnits } from '@/components/common/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import {
    createPsySurvey,
    formatPsySurveyError,
    getPsySurvey,
    listPsyTemplates,
    updatePsySurvey,
    type PsyTemplateSummary
} from './endpoints'

type TemplateOpt = PsyTemplateSummary
type TeamOpt = { id: number; name: string }

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

const isEdit = computed(() => route.name === 'PsychosocialSurveyEdit')
const surveyId = computed(() => route.params.id as string)

const title = ref('')
const selectedTemplate = ref<TemplateOpt | null>(null)
const templateOptions = ref<TemplateOpt[]>([])
const opensAt = ref('')
const closesAt = ref('')
const minGroupSize = ref(5)
const selectedTeams = ref<TeamOpt[]>([])
const teamResults = ref<TeamOpt[]>([])
const siteIdsText = ref('')
const saving = ref(false)

const crumbs = computed(() => [
    { name: t('psychosocial_surveys.main.breadcrumb'), path: '/plan/psychosocial-surveys' },
    {
        name: isEdit.value ? t('psychosocial_surveys.form.edit_breadcrumb') : t('psychosocial_surveys.form.create_breadcrumb'),
        path: route.fullPath
    }
])

async function onTeamQuery(query: string) {
    const teams = await getOrgUnits('psychosocial_surveys', authStore)
    const q = query.toLowerCase()
    teamResults.value = teams
        .filter((team) => team.name?.toLowerCase().includes(q))
        .map((team) => ({
            id: Number(team.id),
            name: team.name ?? String(team.id)
        }))
}

function parseSiteIds(): number[] {
    return siteIdsText.value
        .split(',')
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !Number.isNaN(n) && n > 0)
}

function toPayload() {
    const audiences: { teamId?: number; siteId?: number }[] = []
    for (const team of selectedTeams.value) {
        audiences.push({ teamId: team.id, siteId: undefined })
    }
    for (const siteId of parseSiteIds()) {
        audiences.push({ siteId, teamId: undefined })
    }
    return {
        templateId: selectedTemplate.value?.id ?? '',
        title: title.value,
        opensAt: new Date(opensAt.value).getTime(),
        closesAt: new Date(closesAt.value).getTime(),
        minGroupSize: minGroupSize.value,
        audiences
    }
}

async function save() {
    saving.value = true
    try {
        if (isEdit.value) {
            await updatePsySurvey(surveyId.value, toPayload(), authStore)
        } else {
            const res = await createPsySurvey(toPayload(), authStore)
            if (res?.id) await router.replace(`/plan/psychosocial-surveys/${res.id}/edit`)
        }
        toast.showToast(t('common.success'), t('psychosocial_surveys.form.saved'), 'success')
        await router.push('/plan/psychosocial-surveys')
    } catch (error: unknown) {
        const err = error as { response?: { data?: unknown } }
        toast.showToast(t('common.error'), formatPsySurveyError(err?.response?.data, t), 'error')
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    await onTeamQuery('')
    templateOptions.value = await listPsyTemplates(authStore)
    if (isEdit.value) {
        const survey = await getPsySurvey(surveyId.value, authStore)
        title.value = survey.title
        selectedTemplate.value = templateOptions.value.find((x) => x.id === survey.templateId) ?? null
        opensAt.value = new Date(survey.opensAt).toISOString().slice(0, 16)
        closesAt.value = new Date(survey.closesAt).toISOString().slice(0, 16)
        minGroupSize.value = survey.minGroupSize
        const siteIds = (survey.audiences ?? [])
            .map((a) => a.siteId)
            .filter((id) => id && id > 0)
        siteIdsText.value = [...new Set(siteIds)].join(', ')
        const teamIds = (survey.audiences ?? [])
            .map((a) => a.teamId)
            .filter((id): id is number => id != null && id > 0)
        if (teamIds.length) {
            await onTeamQuery('')
            selectedTeams.value = teamResults.value.filter((team: TeamOpt) =>
                teamIds.includes(team.id)
            )
        }
    }
})
</script>