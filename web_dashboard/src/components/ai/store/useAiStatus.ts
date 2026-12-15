import { getActivePinia } from 'pinia'
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { getAiStatus, type AiStatus } from '../endpoints'

export const useAiStatusStore = defineStore('aiStatus', () => {
    const status = ref<AiStatus | null>(null)
    const loaded = ref(false)
    const loading = ref(false)

    const agentHelper = computed(() => status.value?.agent_helper ?? false)
    const documentText = computed(() => status.value?.document_text ?? false)
    const clauseSuggestions = computed(() => status.value?.clause_suggestions ?? false)
    const readinessScan = computed(() => status.value?.readiness_scan ?? false)
    const envLocked = computed(() => status.value?.envLocked ?? false)

    async function fetchStatus() {
        const auth = useAuthStore()
        if (!auth.state.isLoggedIn || !auth.state.token) {
            status.value = null
            loaded.value = true
            return
        }
        loading.value = true
        try {
            status.value = await getAiStatus(auth)
        } catch {
            status.value = null
        } finally {
            loading.value = false
            loaded.value = true
        }
    }

    function reset() {
        status.value = null
        loaded.value = false
    }

    return {
        status,
        loaded,
        loading,
        agentHelper,
        documentText,
        clauseSuggestions,
        readinessScan,
        envLocked,
        fetchStatus,
        reset,
    }
})

export function isAgentHelperFeatureOn(): boolean {
    const pinia = getActivePinia()
    if (!pinia) return true
    const store = useAiStatusStore(pinia)
    if (!store.loaded) return true
    return store.agentHelper
}

export async function fetchAiStatusIfPossible(): Promise<void> {
    const pinia = getActivePinia()
    if (!pinia) return
    await useAiStatusStore(pinia).fetchStatus()
}