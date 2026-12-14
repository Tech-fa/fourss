/** Sites module is not part of fourss; stubs keep risk views buildable. */
import type { useAuthStore } from '@/stores/auth'

export type SiteSummary = { id: string; name?: string; code?: string | null }

export const SITES_ERROR_I18N_PREFIX = 'errors.sites'

type AuthStore = ReturnType<typeof useAuthStore>

export async function getSiteOptions(_authStore?: AuthStore) {
    return [] as SiteSummary[]
}