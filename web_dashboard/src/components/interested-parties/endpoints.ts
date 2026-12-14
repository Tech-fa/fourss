import type { useAuthStore } from '@/stores/auth'

export const INTERESTED_PARTIES_ERROR_I18N_PREFIX = 'errors.interested_parties'

type AuthStore = ReturnType<typeof useAuthStore>

export async function getInterestedParties(_authStore?: AuthStore, ..._rest: unknown[]) {
    return { data: [] as { id: string; name: string }[] }
}