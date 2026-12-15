<template>
    <section
        class="rounded-lg border border-neutral-200 p-4"
        :aria-label="t('psychosocial_surveys.inputs.panel_title')"
        test-id="assessment-survey-inputs"
    >
        <h2 class="text-sm font-semibold text-neutral-900">{{ t('psychosocial_surveys.inputs.panel_title') }}</h2>
        <p class="mt-1 text-xs text-neutral-600">{{ t('psychosocial_surveys.inputs.panel_hint') }}</p>

        <div v-if="loading" class="mt-3 text-sm text-neutral-500">{{ t('common.loading') }}</div>
        <template v-else>
            <h3 class="mt-4 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                {{ t('psychosocial_surveys.inputs.linked') }}
            </h3>
            <p v-if="!linked.length" class="mt-2 text-sm text-neutral-500">
                {{ t('psychosocial_surveys.inputs.linked_empty') }}
            </p>
            <ul v-else class="mt-2 space-y-2" role="list">
                <li
                    v-for="link in linked"
                    :key="link.id"
                    class="flex items-start justify-between gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm"
                >
                    <div>
                        <div class="font-medium">{{ link.signal?.dimension?.name }}</div>
                        <div class="text-xs text-neutral-600">
                            {{ t('psychosocial_surveys.signals.index', { value: link.signal?.indexValue }) }}
                        </div>
                    </div>
                    <Can subject="risk_assessments" :actions="['update']">
                        <button
                            type="button"
                            class="text-xs text-red-700 hover:underline"
                            :aria-label="t('psychosocial_surveys.inputs.unlink_aria')"
                            @click="unlink(link.signalId)"
                        >
                            {{ t('psychosocial_surveys.inputs.unlink') }}
                        </button>
                    </Can>
                </li>
            </ul>

            <h3 class="mt-4 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                {{ t('psychosocial_surveys.inputs.available') }}
            </h3>
            <p v-if="!available.length" class="mt-2 text-sm text-neutral-500">
                {{ t('psychosocial_surveys.inputs.available_empty') }}
            </p>
            <ul v-else class="mt-2 space-y-2" role="list">
                <li
                    v-for="signal in availableFiltered"
                    :key="signal.id"
                    class="flex items-start justify-between gap-2 rounded-md border border-dashed border-neutral-200 px-3 py-2 text-sm"
                >
                    <div>
                        <div class="font-medium">{{ signal.dimension?.name }}</div>
                        <div class="text-xs text-neutral-600">
                            {{ t('psychosocial_surveys.signals.index', { value: signal.indexValue }) }}
                        </div>
                    </div>
                    <Can subject="risk_assessments" :actions="['update']">
                        <button
                            type="button"
                            class="text-xs text-primary-700 hover:underline"
                            :aria-label="t('psychosocial_surveys.inputs.link_aria')"
                            @click="link(signal.id)"
                        >
                            {{ t('psychosocial_surveys.inputs.link') }}
                        </button>
                    </Can>
                </li>
            </ul>
        </template>
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX,
    linkAssessmentSurveySignal,
    listAssessmentSurveyInputs,
    listAssessmentSurveySignals,
    unlinkAssessmentSurveySignal,
    type PsyAssessmentSignalLink,
    type PsySignal,
} from './endpoints'

const props = defineProps<{ assessmentId: string }>()

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()
const loading = ref(false)
const linked = ref<PsyAssessmentSignalLink[]>([])
const available = ref<PsySignal[]>([])

const linkedIds = computed(() => new Set(linked.value.map((l) => l.signalId)))
const availableFiltered = computed(() => available.value.filter((s) => !linkedIds.value.has(s.id)))

async function load() {
    if (!props.assessmentId) return
    loading.value = true
    try {
        const [linkedRes, availableRes] = await Promise.all([
            listAssessmentSurveySignals(props.assessmentId, auth),
            listAssessmentSurveyInputs(props.assessmentId, auth),
        ])
        linked.value = linkedRes
        available.value = availableRes
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.inputs.load_error'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

async function link(signalId: string) {
    try {
        await linkAssessmentSurveySignal(props.assessmentId, signalId, auth)
        await load()
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.inputs.link_error'),
            'error',
        )
    }
}

async function unlink(signalId: string) {
    try {
        await unlinkAssessmentSurveySignal(props.assessmentId, signalId, auth)
        await load()
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.inputs.unlink_error'),
            'error',
        )
    }
}

watch(() => props.assessmentId, load, { immediate: true })
onMounted(load)
</script>