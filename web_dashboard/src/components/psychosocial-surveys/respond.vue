<template>
    <div class="min-h-screen bg-neutral-50 px-4 py-6 sm:px-6">
        <main class="mx-auto w-full max-w-md space-y-6">
            <header>
                <h1 class="text-lg font-semibold text-neutral-900">{{ title }}</h1>
                <p class="mt-1 text-sm text-neutral-600">{{ t('psychosocial_surveys.respond.instructions') }}</p>
            </header>

            <p v-if="loading" class="text-sm text-neutral-500">{{ t('common.loading') }}</p>
            <p v-else-if="submitted" class="rounded-md border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                {{ t('psychosocial_surveys.respond.thanks') }}
            </p>
            <form v-else name="psy-respond-form" class="space-y-6" @submit.prevent="submit">
                <div v-if="teamChoiceRequired">
                    <label class="block text-sm font-medium text-neutral-800 mb-1">
                        {{ t('psychosocial_surveys.respond.team_choice') }}
                    </label>
                    <Select2
                        v-model="selectedTeam"
                        :values="teamOptions"
                        :placeholder="t('psychosocial_surveys.respond.team_placeholder')"
                        :display="(team: TeamOption) => team?.name || String(team?.id)"
                    />
                </div>

                <section
                    v-for="dimension in dimensions"
                    :key="dimension.id"
                    class="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
                >
                    <h2 class="text-sm font-semibold text-neutral-900">{{ dimension.name }}</h2>
                    <fieldset
                        v-for="question in dimension.questions"
                        :key="question.id"
                        class="space-y-2"
                    >
                        <legend class="text-sm text-neutral-800">
                            {{ questionText(question.code) }}
                        </legend>
                        <div class="flex flex-wrap gap-2" role="radiogroup" :aria-label="questionText(question.code)">
                            <label
                                v-for="value in scale"
                                :key="value"
                                class="flex min-w-[2.5rem] cursor-pointer flex-col items-center rounded-md border px-2 py-2 text-xs"
                                :class="
                                    answers[question.id] === value
                                        ? 'border-primary-600 bg-primary-50'
                                        : 'border-neutral-200'
                                "
                            >
                                <input
                                    v-model.number="answers[question.id]"
                                    class="sr-only"
                                    type="radio"
                                    :name="`q-${question.id}`"
                                    :value="value"
                                    required
                                />
                                {{ value }}
                            </label>
                        </div>
                        <p class="text-[11px] text-neutral-500">{{ t('psychosocial_surveys.respond.scale_hint') }}</p>
                    </fieldset>
                </section>

                <AppButton
                    button-style="primary"
                    type="submit"
                    class="w-full"
                    :loading="saving"
                    :aria-label="t('psychosocial_surveys.respond.submit_aria')"
                >
                    {{ t('psychosocial_surveys.respond.submit') }}
                </AppButton>
            </form>
        </main>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import Select2 from '@/components/Select2.vue'
import { getOrgUnits } from '@/components/common/endpoints'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX,
    getSurveyQuestionsForRespondent,
    submitSurveyResponse,
} from './endpoints'

type TeamOption = { id: number; name: string }

const { t, te } = useI18n()
const route = useRoute()
const auth = useAuthStore()
const toast = useToast()

const surveyId = route.params.id as string
const loading = ref(true)
const saving = ref(false)
const submitted = ref(false)
const title = ref('')
const dimensions = ref<
    Array<{ id: string; code: string; name: string; questions: Array<{ id: string; code: string }> }>
>([])
const teamChoiceRequired = ref(false)
const eligibleTeamIds = ref<number[]>([])
const teamOptions = ref<TeamOption[]>([])
const selectedTeam = ref<TeamOption | null>(null)
const answers = ref<Record<string, number>>({})
const scale = [1, 2, 3, 4, 5]

function questionText(code: string) {
    const key = `psychosocial_surveys.questions.${code}`
    return te(key) ? t(key) : code
}

async function submit() {
    saving.value = true
    try {
        const answerList = Object.entries(answers.value).map(([questionId, value]) => ({
            questionId,
            value,
        }))
        await submitSurveyResponse(
            surveyId,
            {
                answers: answerList,
                teamId: teamChoiceRequired.value ? selectedTeam.value?.id : undefined,
            },
            auth,
        )
        submitted.value = true
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.respond.submit_error'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

onMounted(async () => {
    try {
        const payload = await getSurveyQuestionsForRespondent(surveyId, auth)
        title.value = payload.title
        dimensions.value = payload.dimensions
        teamChoiceRequired.value = payload.teamChoiceRequired
        eligibleTeamIds.value = payload.eligibleTeamIds
        if (payload.teamChoiceRequired) {
            const teams = await getOrgUnits('psychosocial_surveys', auth)
            const list = (teams || []) as TeamOption[]
            teamOptions.value = list.filter((team) => eligibleTeamIds.value.includes(team.id))
        }
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.respond.load_error'),
            'error',
        )
    } finally {
        loading.value = false
    }
})
</script>