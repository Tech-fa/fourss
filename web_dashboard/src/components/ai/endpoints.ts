import { apiGet, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const AI_ERROR_I18N_PREFIX = 'errors.ai'

type AuthStore = ReturnType<typeof useAuthStore>

export type AiFeatureKey =
    | 'agent_helper'
    | 'document_text'
    | 'clause_suggestions'
    | 'readiness_scan'

export type AiStatus = {
    envLocked: boolean
    agent_helper: boolean
    document_text: boolean
    clause_suggestions: boolean
    readiness_scan: boolean
}

export type AiSettings = {
    enabled: boolean
    disabledFeatures: AiFeatureKey[]
    envLocked: boolean
    crossBorderAcknowledged: boolean
    crossBorderAcknowledgedBy: string | null
    crossBorderAcknowledgedAt: number | null
}

export type AiCallLogItem = {
    id: string
    feature: AiFeatureKey
    userId: string | null
    model: string
    client: string | null
    httpMethod: string
    route: string
    recordType: string | null
    recordId: string | null
    outcome: string
    statusCode: number
    durationMs: number
    calledAt: number
}

export type AiCallLogsPage = {
    items: AiCallLogItem[]
    total: number
    page: number
    perPage: number
}

export type ClauseSuggestionCitation = {
    passage: string
    page: number | null
    sourceType: string
}

export type ClauseSuggestion = {
    id: string
    recordType: string
    recordId: string
    clauseId: string
    clauseNumber: string
    clauseTitle: string
    rationale: string
    status: string
    rejectReason: string | null
    citation: ClauseSuggestionCitation
    evidenceLinkId: string | null
}

export const aiEndpoints = {
    status: '/ai/status',
    settings: '/ai/settings',
    callLogs: '/ai/call-logs',
    clauseSuggestions: '/ai/clause-suggestions',
    clauseSuggestionDecision: (id: string) => `/ai/clause-suggestions/${encodeURIComponent(id)}/decision`,
} as const

export function getAiStatus(auth: AuthStore) {
    return apiGet<AiStatus>(aiEndpoints.status, auth)
}

export function getAiSettings(auth: AuthStore) {
    return apiGet<AiSettings>(aiEndpoints.settings, auth)
}

export function updateAiSettings(
    body: {
        enabled: boolean
        disabledFeatures: AiFeatureKey[]
        crossBorderAcknowledged?: boolean
    },
    auth: AuthStore,
) {
    return apiPut<AiSettings>(aiEndpoints.settings, body, auth)
}

export type AiCallLogsQuery = {
    feature?: AiFeatureKey
    userId?: string
    model?: string
    from?: number
    to?: number
    page?: number
    perPage?: number
}

export function listAiCallLogs(query: AiCallLogsQuery, auth: AuthStore) {
    return apiGet<AiCallLogsPage>(aiEndpoints.callLogs, auth, query)
}

export function listClauseSuggestions(recordType: string, recordId: string, auth: AuthStore) {
    return apiGet<ClauseSuggestion[]>(aiEndpoints.clauseSuggestions, auth, {
        recordType,
        recordId,
    })
}

export function decideClauseSuggestion(
    id: string,
    body: { decision: 'accepted' | 'rejected'; rejectReason?: string },
    auth: AuthStore,
) {
    return apiPut<ClauseSuggestion>(aiEndpoints.clauseSuggestionDecision(id), body, auth)
}