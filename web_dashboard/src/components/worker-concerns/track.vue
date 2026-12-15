<template>
    <div class="p-6 max-w-md">
        <h1 class="text-xl font-semibold mb-4">{{ t('workerConcerns.track.title') }}</h1>
        <form name="trackConcern" @submit.prevent="lookup">
            <label class="block text-sm mb-1" for="track-code">{{ t('workerConcerns.track.code_label') }}</label>
            <AppInput id="track-code" v-model="code" name="code" hide-icon test-id="track-code-input" />
            <AppButton button-style="primary" type="submit" class="mt-3" :loading="loading" test-id="track-submit">
                {{ t('workerConcerns.track.submit') }}
            </AppButton>
        </form>
        <div v-if="result" class="mt-6 border rounded-md p-4" test-id="track-result">
            <p>
                <span class="font-medium">{{ t('workerConcerns.track.status_label') }}:</span>
                {{ t(`workerConcerns.status.${result.status}`) }}
            </p>
            <p class="mt-2">
                <span class="font-medium">{{ t('workerConcerns.track.response_label') }}:</span>
                {{ result.response || '—' }}
            </p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppInput from '../AppInput.vue'
import AppButton from '../AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { trackConcern, type WorkerConcernStatus } from './endpoints'

const { t } = useI18n()
const auth = useAuthStore()
const code = ref('')
const loading = ref(false)
const result = ref<{ status: WorkerConcernStatus; response?: string | null } | null>(null)

const lookup = async () => {
    if (!code.value.trim()) return
    loading.value = true
    try {
        result.value = await trackConcern(auth, code.value.trim())
    } finally {
        loading.value = false
    }
}
</script>