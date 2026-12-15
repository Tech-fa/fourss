<template>
    <section
        v-if="showPanel"
        class="mt-4 rounded-lg border border-neutral-200 bg-white p-4"
        test-id="ai-suggestions-panel"
    >
        <h3 class="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-neutral-800">
            {{ t('ai.suggestions.heading') }}
            <AppButton
                type="button"
                button-style="secondary"
                test-id="ai-suggestions-copy-prompt"
                @click="copyPrompt"
            >
                {{ t('ai.suggestions.copy_prompt') }}
            </AppButton>
        </h3>
        <p v-if="loading" class="text-sm text-neutral-500">{{ t('ai.suggestions.loading') }}</p>
        <p v-else-if="loadError" class="text-sm text-red-600">{{ loadError }}</p>
        <p v-else-if="!pending.length" class="text-sm text-neutral-500">{{ t('ai.suggestions.empty') }}</p>
        <ul v-else class="space-y-3">
            <li
                v-for="item in pending"
                :key="item.id"
                class="rounded-md border border-neutral-100 p-3 text-sm"
                :test-id="`ai-suggestion-${item.id}`"
            >
                <div class="font-medium text-neutral-900">
                    {{ item.clauseNumber }} — {{ item.clauseTitle }}
                </div>
                <p class="mt-2 text-neutral-600">{{ item.rationale }}</p>
                <blockquote class="mt-2 border-l-2 border-neutral-300 pl-3 text-neutral-700 italic">
                    {{ item.citation.passage }}
                </blockquote>
                <p v-if="item.citation.page != null" class="mt-1 text-xs text-neutral-500">
                    {{ t('ai.suggestions.page', { page: item.citation.page }) }}
                </p>
                <div v-if="canEdit" class="mt-3 flex flex-wrap gap-2">
                <Can subject="ai_suggestions" :actions="['update']">
                    <AppButton
                        type="button"
                        button-style="primary"
                        :loading="decidingId === item.id && decidingAction === 'accepted'"
                        :test-id="`ai-suggestion-accept-${item.id}`"
                        @click="decide(item.id, 'accepted')"
                    >
                        {{ t('ai.suggestions.accept') }}
                    </AppButton>
                    <AppButton
                        type="button"
                        button-style="danger"
                        :loading="decidingId === item.id && decidingAction === 'rejected'"
                        :test-id="`ai-suggestion-reject-${item.id}`"
                        @click="decide(item.id, 'rejected')"
                    >
                        {{ t('ai.suggestions.reject') }}
                    </AppButton>
                </Can>
                </div>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import Can from '@/components/Can.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import { useAiStatusStore } from './store/useAiStatus'
import {
    AI_ERROR_I18N_PREFIX,
    decideClauseSuggestion,
    listClauseSuggestions,
    type ClauseSuggestion,
} from './endpoints'

const props = defineProps<{
    recordType: string
    recordId: string
    canEdit?: boolean
}>()

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()
const aiStatus = useAiStatusStore()

const loading = ref(false)
const loadError = ref<string | null>(null)
const suggestions = ref<ClauseSuggestion[]>([])
const decidingId = ref<string | null>(null)
const decidingAction = ref<'accepted' | 'rejected' | null>(null)

const showPanel = computed(
    () =>
        aiStatus.clauseSuggestions &&
        auth.hasPermissions({ subject: 'ai_suggestions', actions: ['read'] }),
)

const pending = computed(() => suggestions.value.filter((item) => item.status === 'pending'))

async function load() {
    if (!showPanel.value || !props.recordType || !props.recordId) {
        suggestions.value = []
        return
    }
    loading.value = true
    loadError.value = null
    try {
        suggestions.value = await listClauseSuggestions(props.recordType, props.recordId, auth)
    } catch (error: unknown) {
        loadError.value =
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, AI_ERROR_I18N_PREFIX) ||
            t('ai.suggestions.load_error')
        suggestions.value = []
    } finally {
        loading.value = false
    }
}

async function decide(id: string, decision: 'accepted' | 'rejected') {
    decidingId.value = id
    decidingAction.value = decision
    try {
        await decideClauseSuggestion(id, { decision }, auth)
        toast.showToast(t('common.success'), t('ai.suggestions.decided'), 'success')
        await load()
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, AI_ERROR_I18N_PREFIX) ||
                t('ai.suggestions.decide_error'),
            'error',
        )
    } finally {
        decidingId.value = null
        decidingAction.value = null
    }
}

function copyPrompt() {
    const text = t('ai.suggestions.copy_prompt_text')
    void navigator.clipboard.writeText(text)
    toast.showToast(t('common.success'), t('ai.suggestions.copied'), 'success')
}

onMounted(async () => {
    if (!aiStatus.loaded) await aiStatus.fetchStatus()
    await load()
})
watch(() => [props.recordType, props.recordId, showPanel.value], load)
watch(() => aiStatus.clauseSuggestions, load)
</script>