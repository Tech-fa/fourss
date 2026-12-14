import type { useAuthStore } from '@/stores/auth'

export const ISSUES_ERROR_I18N_PREFIX = 'errors.issues'

type AuthStore = ReturnType<typeof useAuthStore>

export async function getIssues(_authStore?: AuthStore, ..._rest: unknown[]) {
    return { data: [] as { id: string; name: string }[] }
}