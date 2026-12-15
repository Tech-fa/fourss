<template>
    <div class="min-h-screen bg-neutral-50">
        <BreadCrums :crumbs="crumbs" />
        <main class="mx-auto max-w-7xl space-y-4 px-6 py-8">
            <div>
                <h1 class="text-lg font-semibold text-neutral-900">{{ t('ai.settings.title') }}</h1>
                <p class="text-sm text-neutral-600">{{ t('ai.settings.subtitle') }}</p>
            </div>
            <Tabs v-model="currentTab" :tabs="tabLabels" :disabled-tabs="disabledTabs" test-id="ai-settings-tabs" />
            <div v-if="currentTab === 0" class="rounded-lg border border-neutral-200 bg-white p-4">
                <Can subject="ai_settings" :actions="['read', 'update']" showIfNoPermission>
                    <p v-if="settingsLoading" class="text-sm text-neutral-500">{{ t('ai.settings.loading') }}</p>
                    <p v-else-if="settingsError" class="text-sm text-red-600">{{ settingsError }}</p>
                    <form v-else class="max-w-xl space-y-4" @submit.prevent="save">
                        <p
                            v-if="envLocked"
                            class="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
                            test-id="ai-settings-env-locked"
                        >
                            {{ t('ai.settings.env_locked') }}
                        </p>
                        <label class="flex cursor-pointer items-center gap-2 text-sm font-medium text-neutral-800">
                            <input
                                v-model="enabled"
                                type="checkbox"
                                :disabled="envLocked || !canUpdate"
                                test-id="ai-settings-enabled"
                            />
                            {{ t('ai.settings.enabled_label') }}
                        </label>
                        <label
                            class="flex cursor-pointer items-start gap-2 text-sm text-neutral-700"
                            test-id="ai-settings-cross-border"
                        >
                            <input
                                v-model="crossBorderAcknowledged"
                                type="checkbox"
                                :disabled="envLocked || !canUpdate"
                            />
                            <span>{{ t('ai.settings.cross_border_label') }}</span>
                        </label>
                        <fieldset :disabled="!enabled || envLocked || !canUpdate" class="space-y-3 border-0 p-0">
                            <legend class="mb-2 text-sm font-medium text-neutral-800">
                                {{ t('ai.settings.features_heading') }}
                            </legend>
                            <label
                                v-for="feature in featureKeys"
                                :key="feature"
                                class="flex items-center gap-2 text-sm text-neutral-700"
                            >
                                <input
                                    v-model="featureOn[feature]"
                                    type="checkbox"
                                    :test-id="`ai-settings-feature-${feature}`"
                                />
                                {{ t(`ai.features.${feature}`) }}
                            </label>
                        </fieldset>
                        <Can subject="ai_settings" :actions="['update']">
                            <AppButton
                                type="submit"
                                button-style="primary"
                                :loading="saving"
                                :disabled="envLocked"
                                test-id="ai-settings-save"
                            >
                                {{ t('common.save') }}
                            </AppButton>
                        </Can>
                    </form>
                </Can>
            </div>
            <div v-else-if="currentTab === 1" class="rounded-lg border border-neutral-200 bg-white p-4">
                <Can subject="ai_call_logs" :actions="['read']" showIfNoPermission>
                    <AiCallLogTable />
                </Can>
            </div>
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/AppButton.vue'
import BreadCrums from '@/components/breadCrums.vue'
import Can from '@/components/Can.vue'
import Tabs from '@/components/Tabs.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/stores/notification'
import { formatApiErrorMessage } from '@/util/util'
import AiCallLogTable from './AiCallLogTable.vue'
import { useAiStatusStore } from './store/useAiStatus'
import {
    AI_ERROR_I18N_PREFIX,
    getAiSettings,
    updateAiSettings,
    type AiFeatureKey,
} from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()
const toast = useToast()

const featureKeys: AiFeatureKey[] = [
    'agent_helper',
    'document_text',
    'clause_suggestions',
    'readiness_scan',
]

const crumbs = computed(() => [
    {
        name: t('ai.settings.title'),
        path: '/admin/ai',
        icon: 'fa-solid fa-wand-magic-sparkles text-neutral-700 text-2xl',
    },
])

const tabLabels = computed(() => [t('ai.settings.tab_settings'), t('ai.settings.tab_call_log')])

const currentTab = ref(0)
const settingsLoading = ref(true)
const settingsError = ref<string | null>(null)
const saving = ref(false)
const enabled = ref(false)
const envLocked = ref(false)
const crossBorderAcknowledged = ref(false)

const featureOn = reactive<Record<AiFeatureKey, boolean>>({
    agent_helper: true,
    document_text: true,
    clause_suggestions: true,
    readiness_scan: true,
})

const canUpdate = computed(() =>
    auth.hasPermissions({ subject: 'ai_settings', actions: ['update'] }),
)

const canReadCallLogs = computed(() =>
    auth.hasPermissions({ subject: 'ai_call_logs', actions: ['read'] }),
)

const disabledTabs = computed(() => (canReadCallLogs.value ? [] : [1]))

function disabledFeaturesFromUi(): AiFeatureKey[] {
    return featureKeys.filter((key) => !featureOn[key])
}

function applySettings(data: {
    enabled: boolean
    disabledFeatures: AiFeatureKey[]
    envLocked: boolean
    crossBorderAcknowledged?: boolean
}) {
    enabled.value = data.enabled
    envLocked.value = data.envLocked
    crossBorderAcknowledged.value = data.crossBorderAcknowledged ?? false
    for (const key of featureKeys) {
        featureOn[key] = !data.disabledFeatures.includes(key)
    }
}

async function loadSettings() {
    settingsLoading.value = true
    settingsError.value = null
    try {
        applySettings(await getAiSettings(auth))
    } catch (error: unknown) {
        settingsError.value =
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, AI_ERROR_I18N_PREFIX) ||
            t('ai.settings.load_error')
    } finally {
        settingsLoading.value = false
    }
}

async function save() {
    saving.value = true
    try {
        const updated = await updateAiSettings(
            {
                enabled: enabled.value,
                disabledFeatures: disabledFeaturesFromUi(),
                crossBorderAcknowledged: crossBorderAcknowledged.value,
            },
            auth,
        )
        applySettings(updated)
        await useAiStatusStore().fetchStatus()
        toast.showToast(t('common.success'), t('ai.settings.saved'), 'success')
    } catch (error: unknown) {
        toast.showToast(
            t('common.error'),
            formatApiErrorMessage((error as { response?: { data?: unknown } })?.response?.data, t, AI_ERROR_I18N_PREFIX) ||
                t('ai.settings.save_error'),
            'error',
        )
    } finally {
        saving.value = false
    }
}

watch(
    () => canReadCallLogs.value,
    (allowed) => {
        if (!allowed && currentTab.value === 1) currentTab.value = 0
    },
)

onMounted(loadSettings)
</script>