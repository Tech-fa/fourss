import { apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

type AuthStore = ReturnType<typeof useAuthStore>

export type BinderSummaryRow = {
    clauseId: string
    number: string
    title: string
    kind: string
    depth: number
    parentId: string | null
    applicable: boolean
    owner: { userId: string; name: string } | null
    controllingDocumentCount: number
    recordCount: number
    latestRecordDate: number | null
    latestInternalAuditResult: {
        gradeCode: string
        auditInstanceId: string
        endDate: number
    }
    openNonconformityCount: number | null
    stale: boolean
    candidateCount: number
}

export type BinderSummary = {
    rows: BinderSummaryRow[]
    staleMonths: number
    openNonconformitiesAvailable: boolean
}

export type BinderClauseDetail = {
    clauseId: string
    number: string
    title: string
    applicable: boolean
    owner: { userId: string; name: string } | null
    controllingDocuments: {
        linkId: string
        recordType: string
        documentCode: string
        title: string
        versionLabel: string
        status: string
        nextReviewDate: number | null
        href: string
    }[]
    records: {
        linkId: string
        recordType: string
        title: string
        date: number | null
        href: string
    }[]
    latestInternalAuditResult: {
        gradeCode: string
        auditInstanceId: string
        endDate: number
    }
    openNonconformities: { id: string; title: string; status: string }[] | null
    stale: boolean
    candidates: {
        linkId: string
        recordType: string
        title: string
        date: number | null
        sourceClauseNumber: string
        crosswalkRelation: string
        href: string
    }[]
}

export async function fetchBinderSummary(
    auth: AuthStore,
    params: {
        standardVersionId: string
        staleOnly?: boolean
        withoutOwner?: boolean
    }
): Promise<BinderSummary> {
    const search = new URLSearchParams({ standardVersionId: params.standardVersionId })
    if (params.staleOnly) search.set('staleOnly', 'true')
    if (params.withoutOwner) search.set('withoutOwner', 'true')
    return apiGet<BinderSummary>(`/evidence/binder?${search.toString()}`, auth)
}

export async function fetchBinderClause(
    auth: AuthStore,
    clauseId: string
): Promise<BinderClauseDetail> {
    return apiGet<BinderClauseDetail>(
        `/evidence/binder/clauses/${encodeURIComponent(clauseId)}`,
        auth
    )
}

export async function putClauseOwner(
    auth: AuthStore,
    clauseId: string,
    userId: string
): Promise<{ userId: string; name: string }> {
    return apiPut<{ userId: string; name: string }>(
        `/evidence/binder/clauses/${encodeURIComponent(clauseId)}/owner`,
        { userId },
        auth
    )
}

export async function acceptBinderCandidate(
    auth: AuthStore,
    clauseId: string,
    linkId: string
): Promise<void> {
    await apiPost(
        `/evidence/binder/clauses/${encodeURIComponent(clauseId)}/candidates/${encodeURIComponent(linkId)}/accept`,
        {},
        auth
    )
}

export async function dismissBinderCandidate(
    auth: AuthStore,
    clauseId: string,
    linkId: string,
    note?: string
): Promise<void> {
    await apiPost(
        `/evidence/binder/clauses/${encodeURIComponent(clauseId)}/candidates/${encodeURIComponent(linkId)}/dismiss`,
        { note },
        auth
    )
}

export async function fetchBinderSettings(
    auth: AuthStore
): Promise<{ staleMonths: number }> {
    return apiGet<{ staleMonths: number }>('/evidence/binder/settings', auth)
}

export async function updateBinderSettings(
    auth: AuthStore,
    staleMonths: number
): Promise<{ staleMonths: number }> {
    return apiPut<{ staleMonths: number }>(
        '/evidence/binder/settings',
        { staleMonths },
        auth
    )
}