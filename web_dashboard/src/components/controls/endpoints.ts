import type { useAuthStore } from '@/stores/auth'

export type UniversalControl = {
    id: string
    name: string
    status: string
    monitoringFrequency: string
}

type AuthStore = ReturnType<typeof useAuthStore>

export async function getUniversalControls(_authStore?: AuthStore, ..._rest: unknown[]) {
    return [] as UniversalControl[]
}