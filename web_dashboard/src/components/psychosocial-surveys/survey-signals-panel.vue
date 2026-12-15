<template>
    <section class="rounded-lg border border-neutral-200 bg-neutral-50 p-4" :aria-label="t('psychosocial_surveys.signals.panel_title')">
        <h2 class="text-sm font-semibold text-neutral-900">{{ t('psychosocial_surveys.signals.panel_title') }}</h2>
        <p class="mt-1 text-xs text-neutral-600">{{ t('psychosocial_surveys.signals.panel_hint') }}</p>
        <p v-if="loading" class="mt-3 text-sm text-neutral-500">{{ t('common.loading') }}</p>
        <p v-else-if="!signals.length" class="mt-3 text-sm text-neutral-500">
            {{ t('psychosocial_surveys.signals.empty') }}
        </p>
        <ul v-else class="mt-3 space-y-2" role="list">
            <li
                v-for="signal in signals"
                :key="signal.id"
                class="rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm"
            >
                <div class="font-medium text-neutral-900">
                    {{ signal.dimension?.name || signal.dimensionId }}
                </div>
                <div class="text-xs text-neutral-600">
                    {{ t('psychosocial_surveys.signals.index', { value: signal.indexValue }) }}
                    · {{ t('psychosocial_surveys.signals.responses', { count: signal.responseCount }) }}
                </div>
                <div v-if="signal.survey?.title" class="text-xs text-neutral-500">
                    {{ signal.survey.title }}
                </div>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import {
    PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX,
    listPsySignals,
    type PsySignal,
} from './endpoints'

const props = defineProps<{
    hazardTypeId?: string | null
    teamId?: number | null
}>()

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()
const loading = ref(false)
const signals = ref<PsySignal[]>([])

async function load() {
    if (!props.hazardTypeId) {
        signals.value = []
        return
    }
    loading.value = true
    try {
        signals.value = await listPsySignals(auth, {
            hazardTypeId: props.hazardTypeId,
            teamId: props.teamId ?? undefined,
        })
    } catch (error: any) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage(error?.response?.data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX) ||
                t('psychosocial_surveys.signals.load_error'),
            'error',
        )
    } finally {
        loading.value = false
    }
}

watch(() => [props.hazardTypeId, props.teamId], load, { immediate: true })
onMounted(load)
</script>