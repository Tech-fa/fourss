import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const EVIDENCE_ERROR_I18N_PREFIX = 'errors.evidence'

type AuthStore = ReturnType<typeof useAuthStore>

export type EvidenceLinkSource = 'manual' | 'rule' | 'ai'

export type ResolvedEvidenceVersion = {
    id: string
    label: string
    pinned: boolean
}

export type EvidenceLink = {
    id: string
    clauseId: string
    clauseNumber: string
    clauseTitle: string
    standardVersionId: string
    standardVersionLabel: string
    recordType: string
    recordId: string
    recordVersionId: string | null
    source: EvidenceLinkSource
    ruleId: string | null
    note: string | null
    resolvedVersion: ResolvedEvidenceVersion | null
    recordTitle?: string | null
    recordLink?: string
    clauseApplicable: boolean
}

export type EvidenceLinksPage = {
    items: EvidenceLink[]
    total: number
    page: number
    perPage: number
}

export type EvidenceRecordType = {
    type: string
    defaultClauses: string[]
    permissionSubject: string
}

export type EvidenceRule = {
    id: string
    recordType: string
    clauseId: string
    clauseNumber: string
    clauseTitle: string
    standardVersionLabel: string
    enabled: boolean
    seeded: boolean
}

export function listEvidenceRecordTypes(auth: AuthStore) {
    return apiGet<EvidenceRecordType[]>('/evidence/record-types', auth)
}

export function listEvidenceLinksForRecord(
    recordType: string,
    recordId: string,
    auth: AuthStore,
    page = 1,
    perPage = 100,
) {
    return apiGet<EvidenceLinksPage>('/evidence/links', auth, {
        recordType,
        recordId,
        page,
        perPage,
    })
}

export function listEvidenceLinksForClause(clauseId: string, auth: AuthStore, page = 1, perPage = 50) {
    return apiGet<EvidenceLinksPage>('/evidence/links', auth, { clauseId, page, perPage })
}

export function createEvidenceLinks(
    body: {
        recordType: string
        recordId: string
        recordVersionId?: string
        clauseIds: string[]
        note?: string
    },
    auth: AuthStore,
) {
    return apiPost<EvidenceLink[]>('/evidence/links', body, auth)
}

export function updateEvidenceLinkNote(id: string, note: string | null, auth: AuthStore) {
    return apiPut<EvidenceLink>(`/evidence/links/${id}`, { note }, auth)
}

export function pinEvidenceLink(id: string, recordVersionId: string | null, auth: AuthStore) {
    return apiPut<EvidenceLink>(`/evidence/links/${id}/pin`, { recordVersionId }, auth)
}

export function deleteEvidenceLink(id: string, auth: AuthStore) {
    return apiDelete(`/evidence/links/${id}`, auth)
}

export function listEvidenceRules(auth: AuthStore) {
    return apiGet<EvidenceRule[]>('/evidence/rules', auth)
}

export function createEvidenceRule(body: { recordType: string; clauseId: string }, auth: AuthStore) {
    return apiPost<EvidenceRule>('/evidence/rules', body, auth)
}

export function updateEvidenceRule(id: string, enabled: boolean, auth: AuthStore) {
    return apiPut<EvidenceRule>(`/evidence/rules/${id}`, { enabled }, auth)
}

export function deleteEvidenceRule(id: string, auth: AuthStore) {
    return apiDelete(`/evidence/rules/${id}`, auth)
}

export function applyEvidenceRule(id: string, auth: AuthStore) {
    return apiPost<{ created: number }>(`/evidence/rules/${id}/apply`, {}, auth)
}