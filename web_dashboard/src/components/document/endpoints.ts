import { apiGet, apiPost } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import type {
    DocumentReviewRecord,
    DocumentReviewReport,
    OhsaPolicyStatusEntry,
} from '@/util/interfaces'

type AuthStore = ReturnType<typeof useAuthStore>

export const DOCUMENT_REVIEW_ERROR_I18N_PREFIX = 'errors.document_review'

export type CreateDocumentReviewBody = {
    outcome: 'no_change' | 'revise'
    comment: string
    reason?: string
}

export type ReviewReportQuery = {
    siteId?: string
    ownerId?: string
    teamId?: number
    ohsaOnly?: boolean
}

export function createDocumentReview(
    documentId: string,
    body: CreateDocumentReviewBody,
    authStore: AuthStore,
) {
    return apiPost<DocumentReviewRecord>(`/documents/${documentId}/reviews`, body, authStore)
}

export async function listDocumentReviews(documentId: string, authStore: AuthStore) {
    const res = await apiGet<{ items: DocumentReviewRecord[] } | DocumentReviewRecord[]>(
        `/documents/${documentId}/reviews`,
        authStore,
    )
    return Array.isArray(res) ? res : res.items ?? []
}

export function getDocumentReviewReport(query: ReviewReportQuery, authStore: AuthStore) {
    const params = new URLSearchParams()
    if (query.siteId) params.set('siteId', query.siteId)
    if (query.ownerId) params.set('ownerId', query.ownerId)
    if (query.teamId != null) params.set('teamId', String(query.teamId))
    if (query.ohsaOnly) params.set('ohsaOnly', 'true')
    const q = params.toString()
    return apiGet<DocumentReviewReport>(
        `/documents/review-report${q ? `?${q}` : ''}`,
        authStore,
    )
}

export function getOhsaPolicies(authStore: AuthStore) {
    return apiGet<{ policies: OhsaPolicyStatusEntry[] } | OhsaPolicyStatusEntry[]>(
        '/documents/ohsa-policies',
        authStore,
    ).then((res) => (Array.isArray(res) ? res : res.policies ?? []))
}