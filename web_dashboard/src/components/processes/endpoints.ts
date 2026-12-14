import type { useAuthStore } from '@/stores/auth'

export type ProcessSummary = {
    id: string
    name: string
    code?: string | null
    organizationUnits?: { id: number; name: string }[]
}
export type ProcessLinkSummary = { id: string; name: string }

type AuthStore = ReturnType<typeof useAuthStore>

export async function getProcessOptions(_authStore?: AuthStore, ..._rest: unknown[]) {
    return [] as ProcessSummary[]
}

export async function getProcess(_id: string, _authStore?: AuthStore) {
    return null
}