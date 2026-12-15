import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { AuditFindingGrade } from '@/util/interfaces'

interface AuthStore {
    logout: Function
    setLoginState: Function
    renewToken: Function
    state: { token: string | null; expiryDate: number }
    hasPermissions: Function
}

export function listFindingGrades(auth: AuthStore) {
    return apiGet<AuditFindingGrade[]>('/audits/finding-grades', auth)
}

export function createFindingGrade(
    body: { name: string; category: string; colour: string; sortOrder?: number },
    auth: AuthStore
) {
    return apiPost<AuditFindingGrade>('/audits/finding-grades', body, auth)
}

export function updateFindingGrade(
    id: string,
    body: { name?: string; colour?: string; sortOrder?: number },
    auth: AuthStore
) {
    return apiPut<AuditFindingGrade>(`/audits/finding-grades/${id}`, body, auth)
}

export function deleteFindingGrade(id: string, auth: AuthStore) {
    return apiDelete(`/audits/finding-grades/${id}`, auth)
}

export function previewAuditReportPdf(instanceId: string, auth: AuthStore) {
    return apiGet<Blob>(
        `/audits/instances/${encodeURIComponent(instanceId)}/report/preview`,
        auth,
        {},
        'blob'
    )
}

export function issueAuditReport(
    instanceId: string,
    body: {
        title?: string
        recipients: Array<{ userId?: string; name: string; email?: string }>
    },
    auth: AuthStore
) {
    return apiPost<{ id: string }>(
        `/audits/instances/${encodeURIComponent(instanceId)}/report/issue`,
        body,
        auth
    )
}

export type CoverageCellStatus = 'audited' | 'planned' | 'not_covered'

export interface AuditCoverageRow {
    key: string
    kind: 'clause' | 'site' | 'process'
    label: string
    parentKey?: string | null
    cells: Record<number, CoverageCellStatus>
}

export interface AuditCoverageSummary {
    applicableLeafClauses: number
    applicableLeafClausesAuditedInCycle: number
    applicableLeafClauseAuditedPercent: number
    activeSites: number
    sitesAuditedAtLeastOnceInCycle: number
    siteAuditedPercent: number
}

export interface AuditProgramCoverageResponse {
    years: number[]
    clauseRows: AuditCoverageRow[]
    siteRows: AuditCoverageRow[]
    processRows: AuditCoverageRow[]
    summary: AuditCoverageSummary
}

export interface AuditPlanningSignalView {
    key: string
    labelKey: string
    points: number
    detail: string
}

export interface AuditFrequencyDecisionView {
    id: string
    subjectType: 'site' | 'process'
    siteId?: string | null
    processName?: string | null
    score: number
    suggestedIntervalMonths: number
    signals: Record<string, unknown>
    decision: 'accepted' | 'overridden'
    intervalMonths: number
    reason?: string | null
    decidedBy: string
    decidedAt: number
}

export interface AuditFrequencySuggestion {
    subjectType: 'site' | 'process'
    siteId?: string | null
    siteName?: string | null
    processName?: string | null
    signals: AuditPlanningSignalView[]
    score: number
    suggestedIntervalMonths: number
    currentDecision?: AuditFrequencyDecisionView | null
}

export interface AuditFrequencySuggestionsResponse {
    sites: AuditFrequencySuggestion[]
    processes: AuditFrequencySuggestion[]
}

export function getAuditProgramCoverage(
    programId: string,
    standardVersionId: string,
    auth: AuthStore
) {
    const params = new URLSearchParams({ standardVersionId })
    return apiGet<AuditProgramCoverageResponse>(
        `/audits/programs/${encodeURIComponent(programId)}/coverage?${params.toString()}`,
        auth
    )
}

export function getAuditFrequencySuggestions(programId: string, auth: AuthStore) {
    return apiGet<AuditFrequencySuggestionsResponse>(
        `/audits/programs/${encodeURIComponent(programId)}/frequency-suggestions`,
        auth
    )
}

export function recordAuditFrequencyDecision(
    programId: string,
    body: {
        subjectType: 'site' | 'process'
        siteId?: string
        processName?: string
        decision: 'accepted' | 'overridden'
        intervalMonths?: number
        reason?: string
    },
    auth: AuthStore
) {
    return apiPost<{ decision: AuditFrequencyDecisionView }>(
        `/audits/programs/${encodeURIComponent(programId)}/frequency-decisions`,
        body,
        auth
    )
}