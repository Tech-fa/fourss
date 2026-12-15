import { apiDelete, apiGet, apiPost, apiPostFormData, apiPut } from '@/util/api'

interface AuthStore {
    logout: Function
    setLoginState: Function
    renewToken: Function
    state: { token: string | null; expiryDate: number }
    hasPermissions: Function
}

export type LibraryStandard = {
    id: string
    key: string | null
    name: string
    shortName: string | null
    family: string | null
    versions: {
        id: string
        key: string
        label: string
        year: number
        status: string
    }[]
}

export type PublicClause = {
    id: string
    parentId: string | null
    number: string
    title: string
    kind: string
    sortOrder: number
    depth: number
    guidance: string | null
    applicable: boolean
    children?: PublicClause[]
    documentedInformation?: {
        id: string
        key: string
        title: string
        kind: string
        description: string
        sortOrder: number
    }[]
    scoring?: {
        pointsPossible: number
        scoringType: string | null
        verificationTechniques: string[] | null
        splitCells: boolean
        legislated: boolean
    } | null
    licensedText?: string | null
}

export type ImportStandardResult = {
    added: number
    updated: number
    unchanged: number
    missingInFile: string[]
}

export type CorQuestionImportResult = {
    added: number
    updated: number
    unchanged: number
    missingInFile: string[]
    elementTotals: { number: string; expected: number; loaded: number }[]
    grandTotal: { expected: number; loaded: number }
}

export function fetchStandardsLibrary(auth: AuthStore) {
    return apiGet<LibraryStandard[]>('/standards/library', auth)
}

export function fetchVersionClauses(versionId: string, auth: AuthStore) {
    return apiGet<PublicClause[]>(`/standards/versions/${versionId}/clauses`, auth)
}

export function fetchClause(clauseId: string, auth: AuthStore) {
    return apiGet<PublicClause>(`/standards/clauses/${clauseId}`, auth)
}

export function searchClauses(query: string, auth: AuthStore, limit = 25) {
    const params = new URLSearchParams({ q: query, limit: String(limit) })
    return apiGet<PublicClause[]>(`/standards/clauses/search?${params.toString()}`, auth)
}

export function importStandardFile(body: Record<string, unknown>, auth: AuthStore) {
    return apiPost<ImportStandardResult>('/standards/import', body, auth)
}

export function setClauseApplicability(
    clauseId: string,
    body: { applicable: boolean; justification?: string },
    auth: AuthStore
) {
    return apiPut(`/standards/clauses/${clauseId}/applicability`, body, auth)
}

export function setClauseLicensedText(
    clauseId: string,
    body: { licensedText: string | null },
    auth: AuthStore
) {
    return apiPut(`/standards/clauses/${clauseId}/licensed-text`, body, auth)
}

export function setVersionCurrent(versionId: string, auth: AuthStore) {
    return apiPut(`/standards/versions/${versionId}/current`, {}, auth)
}

export function downloadCorQuestionTemplate(auth: AuthStore) {
    return apiGet<Blob>('/standards/cor-2020/questions/template', auth, {}, 'blob')
}

export function importCorQuestions(file: File, auth: AuthStore) {
    const formData = new FormData()
    formData.append('file', file)
    return apiPostFormData<CorQuestionImportResult>(
        '/standards/cor-2020/questions/import',
        formData,
        auth
    )
}

export type CrosswalkRow = {
    id: string
    sourceClauseId: string
    sourceNumber: string
    sourceTitle: string
    targetClauseId: string
    targetNumber: string
    targetTitle: string
    relation: string
    note: string | null
    origin: string
}

export function fetchCrosswalks(sourceVersionId: string, targetVersionId: string, auth: AuthStore) {
    const params = new URLSearchParams({ sourceVersionId, targetVersionId })
    return apiGet<CrosswalkRow[]>(`/standards/crosswalks?${params.toString()}`, auth)
}

export function createCrosswalk(
    body: {
        sourceClauseId: string
        targetClauseId: string
        relation: string
        note?: string
    },
    auth: AuthStore
) {
    return apiPost<CrosswalkRow>('/standards/crosswalks', body, auth)
}

export function deleteCrosswalk(id: string, auth: AuthStore) {
    return apiDelete(`/standards/crosswalks/${id}`, auth)
}

export function importCrosswalkCsv(
    file: File,
    sourceVersionId: string,
    targetVersionId: string,
    auth: AuthStore
) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('sourceVersionId', sourceVersionId)
    formData.append('targetVersionId', targetVersionId)
    return apiPostFormData<{ created: CrosswalkRow[]; skipped: { row: number; reason: string }[] }>(
        '/standards/crosswalks/import',
        formData,
        auth
    )
}

export type TransitionReport = {
    fromVersionId: string
    toVersionId: string
    fromVersionLabel: string
    toVersionLabel: string
    rows: {
        side: string
        clauseId: string
        number: string
        title: string
        classification: string
        newNumber: string | null
        referenceCounts: Record<string, number>
    }[]
}

export function fetchTransitionReport(fromVersionId: string, toVersionId: string, auth: AuthStore) {
    const params = new URLSearchParams({ fromVersionId })
    return apiGet<TransitionReport>(
        `/standards/versions/${encodeURIComponent(toVersionId)}/transition?${params.toString()}`,
        auth
    )
}

export function createTransitionPlan(fromVersionId: string, toVersionId: string, auth: AuthStore) {
    return apiPost<{ id: string }>('/standards/transitions', { fromVersionId, toVersionId }, auth)
}

export function fetchCorEquivalency(auth: AuthStore) {
    return apiGet<{
        slots: { kind: string; status: string; document: { id: string; documentTitle: string } | null }[]
    }>('/standards/cor-equivalency', auth)
}