import { apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const READINESS_ERROR_I18N_PREFIX = 'errors.readiness_scan'

type AuthStore = ReturnType<typeof useAuthStore>

export type ReadinessScanSummary = {
    id: string
    gapAssessmentId: string
    title: string
    status: string
    teamId: number
    standardVersionId: string
    sourceDocumentIds: string[]
    model: string | null
    createdAt: number
    findingsPending?: number
    findingsAccepted?: number
    findingsRejected?: number
    sourcesReadable?: number
}

export type ReadinessFinding = {
    id: string
    gapItemId: string
    clauseId: string
    aspect: 'documented' | 'implemented'
    proposedResult: string
    findingText: string
    status: string
    searchedSourceIds: string[] | null
    citations: {
        id: string
        sourceType: string
        documentId: string | null
        documentTitle: string | null
        page: number | null
        passage: string
        recordType: string | null
        recordId: string | null
    }[]
}

export type ReadinessScanDetail = ReadinessScanSummary & {
    findings: ReadinessFinding[]
}

export function createReadinessScan(
    authStore: AuthStore,
    body: {
        title: string
        teamId: number
        templateId: string
        standardVersionId: string
        sourceDocumentIds: string[]
    },
) {
    return apiPost<ReadinessScanSummary>('/ai/readiness-scans', body, authStore)
}

export function listReadinessScans(
    authStore: AuthStore,
    params: { gapAssessmentId?: string; teamId?: number } = {},
) {
    return apiGet<ReadinessScanSummary[]>('/ai/readiness-scans', authStore, params)
}

export function getReadinessScan(authStore: AuthStore, id: string) {
    return apiGet<ReadinessScanDetail>(`/ai/readiness-scans/${id}`, authStore)
}

export function decideGapFinding(
    authStore: AuthStore,
    findingId: string,
    decision: 'accepted' | 'rejected',
) {
    return apiPut<ReadinessFinding>(
        `/ai/gap-findings/${findingId}/decision`,
        { decision },
        authStore,
    )
}