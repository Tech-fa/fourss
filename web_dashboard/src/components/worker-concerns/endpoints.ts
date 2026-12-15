import { apiGet, apiPost, apiPostFormData, apiPut, apiDelete } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import type { PaginatedResponse } from '@/util/interfaces'

export const CONCERN_ERROR_PREFIX = 'errors.concern'

export type WorkerConcernKind = 'suggestion' | 'concern'
export type WorkerConcernStatus = 'submitted' | 'under_review' | 'responded' | 'closed'

export type WorkerConcernSummary = {
    id: string
    reference: string
    kind: WorkerConcernKind
    title: string
    status: WorkerConcernStatus
    anonymous: boolean
    siteId?: string | null
    teamId: number
    createdAt: number
    response?: string | null
}

export type WorkerConcernDetail = WorkerConcernSummary & {
    description: string
    response?: string | null
    assigneeId?: string | null
    files: { id: string; fileId: string; url?: string; name?: string }[]
}

export type CreateConcernResult = {
    id: string
    reference: string
    trackingCode?: string
}

export async function createConcern(
    auth: ReturnType<typeof useAuthStore>,
    body: FormData,
) {
    return apiPostFormData<CreateConcernResult>('/worker-concerns', body, auth)
}

export async function listMyConcerns(auth: ReturnType<typeof useAuthStore>) {
    return apiGet<{ data: WorkerConcernSummary[] }>('/worker-concerns/my', auth)
}

export async function trackConcern(auth: ReturnType<typeof useAuthStore>, code: string) {
    return apiPost<{ status: WorkerConcernStatus; response?: string | null }>(
        '/worker-concerns/track',
        { code },
        auth,
    )
}

export async function listConcerns(
    auth: ReturnType<typeof useAuthStore>,
    params: Record<string, string | number | undefined>,
) {
    const q = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') q.set(k, String(v))
    })
    const suffix = q.toString() ? `?${q}` : ''
    return apiGet<
        PaginatedResponse<WorkerConcernSummary> & {
            statusCounts: Record<WorkerConcernStatus, number>
        }
    >(`/worker-concerns${suffix}`, auth)
}

export async function getConcern(auth: ReturnType<typeof useAuthStore>, id: string) {
    return apiGet<WorkerConcernDetail>(`/worker-concerns/${id}`, auth)
}

export async function updateConcern(
    auth: ReturnType<typeof useAuthStore>,
    id: string,
    body: { assigneeId?: string | null; siteId?: string | null; siteAreaId?: string | null },
) {
    return apiPut<{ id: string }>(`/worker-concerns/${id}`, body, auth)
}

export async function setConcernStatus(
    auth: ReturnType<typeof useAuthStore>,
    id: string,
    status: WorkerConcernStatus,
) {
    return apiPost<{ id: string }>(`/worker-concerns/${id}/status`, { status }, auth)
}

export async function setConcernResponse(
    auth: ReturnType<typeof useAuthStore>,
    id: string,
    response: string,
) {
    return apiPut<{ id: string }>(`/worker-concerns/${id}/response`, { response }, auth)
}

export async function getConcernSettings(auth: ReturnType<typeof useAuthStore>) {
    return apiGet<{ handlingTeamId: number }>('/worker-concerns/settings', auth)
}

export async function updateConcernSettings(
    auth: ReturnType<typeof useAuthStore>,
    handlingTeamId: number,
) {
    return apiPut<{ handlingTeamId: number }>(
        '/worker-concerns/settings',
        { handlingTeamId },
        auth,
    )
}

export async function deleteConcern(auth: ReturnType<typeof useAuthStore>, id: string) {
    return apiDelete<{ id: string }>(`/worker-concerns/${id}`, auth)
}