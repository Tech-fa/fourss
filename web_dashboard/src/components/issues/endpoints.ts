import type { useAuthStore } from '@/stores/auth'
import {
    ContextRegisterStatus,
    getContextIssues,
    ISSUES_ERROR_I18N_PREFIX,
} from '@/components/context/endpoints'

export { ISSUES_ERROR_I18N_PREFIX }

type AuthStore = ReturnType<typeof useAuthStore>

export async function getIssues(authStore?: AuthStore, ..._rest: unknown[]) {
    if (!authStore) {
        return { data: [] as { id: string; name: string }[] }
    }
    const response = await getContextIssues(authStore, {
        page: 1,
        perPage: 500,
        status: ContextRegisterStatus.ACTIVE,
    })
    return {
        data: (response.data || []).map((issue) => ({
            id: issue.id,
            name: issue.title,
        })),
    }
}