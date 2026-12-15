import { apiDelete, apiGet, apiPost, apiPostFormData, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const GAP_ERROR_I18N_PREFIX = 'errors.gap'

export function gapApiErrorBody(error: unknown): unknown {
    const e = error as { response?: { data?: unknown } }
    return e.response?.data ?? error
}

type AuthStore = ReturnType<typeof useAuthStore>

export type GapAssessmentStatus = 'draft' | 'in_progress' | 'completed'
export type GapTemplateStatus = 'draft' | 'published' | 'retired'
export type GapItemPriority = 'high' | 'medium' | 'low'

export type GapScaleLevel = {
    id?: string
    value: number
    key?: string | null
    label: string
    scorePercent: number | null
    isGap: boolean
    isNotApplicable: boolean
    color: string
    sortOrder: number
}

export type GapScale = {
    id: string
    key: string | null
    name: string
    builtIn: boolean
    levels: GapScaleLevel[]
}

export type GapTemplate = {
    id: string
    standardVersionId: string
    name: string
    description: string | null
    scaleId: string
    twoPart: boolean
    implementedWindowMonths: number
    status: GapTemplateStatus
    builtIn: boolean
}

export type GapQuestion = {
    id: string
    templateId: string
    clauseId: string
    clauseDocumentedInformationId: string | null
    text: string
    guidance: string | null
    sortOrder: number
}

export type GapAssessment = {
    id: string
    templateId: string
    standardVersionId: string
    title: string
    teamId: number
    siteId: string | null
    leadAssessorId: string
    status: GapAssessmentStatus
    startedAt: number | null
    completedAt: number | null
}

export type GapItem = {
    id: string
    assessmentId: string
    questionId: string
    clauseId: string
    documentedLevelId: string | null
    implementedLevelId: string | null
    notApplicableJustification: string | null
    gapDescription: string | null
    recommendedAction: string | null
    ownerId: string | null
    priority: GapItemPriority | null
    targetDate: number | null
    scorePercent: number | null
    isGap: boolean
    twoPart: boolean
    linkedEvidenceInWindow: number
}

export async function listGapAssessments(
    authStore: AuthStore,
    params: { page?: number; perPage?: number; status?: GapAssessmentStatus; teamId?: number },
) {
    return apiGet<{ data: GapAssessment[]; currentPage: number; perPage: number; total: number }>(
        '/gap-assessments',
        authStore,
        params,
    )
}

export async function getGapAssessment(authStore: AuthStore, id: string) {
    return apiGet<GapAssessment>(`/gap-assessments/${id}`, authStore)
}

export async function createGapAssessment(
    authStore: AuthStore,
    body: {
        templateId: string
        title: string
        teamId: number
        siteId?: string | null
        leadAssessorId: string
    },
) {
    return apiPost<GapAssessment>('/gap-assessments', body, authStore)
}

export async function updateGapAssessment(
    authStore: AuthStore,
    id: string,
    body: { title?: string; siteId?: string | null; leadAssessorId?: string },
) {
    return apiPut<GapAssessment>(`/gap-assessments/${id}`, body, authStore)
}

export async function completeGapAssessment(authStore: AuthStore, id: string) {
    return apiPut<GapAssessment>(`/gap-assessments/${id}/complete`, {}, authStore)
}

export async function deleteGapAssessment(authStore: AuthStore, id: string) {
    return apiDelete(`/gap-assessments/${id}`, authStore)
}

export async function listGapItems(authStore: AuthStore, assessmentId: string) {
    return apiGet<GapItem[]>(`/gap-assessments/${assessmentId}/items`, authStore)
}

export async function updateGapItem(
    authStore: AuthStore,
    itemId: string,
    body: Partial<{
        documentedLevelId: string | null
        implementedLevelId: string | null
        notApplicableJustification: string | null
        gapDescription: string | null
        recommendedAction: string | null
        ownerId: string | null
        priority: GapItemPriority | null
        targetDate: number | null
    }>,
) {
    return apiPut<GapItem>(`/gap-assessments/items/${itemId}`, body, authStore)
}

export async function addGapItemEvidence(
    authStore: AuthStore,
    itemId: string,
    data: FormData | { recordType: string; recordId: string; recordVersionId?: string; note?: string },
) {
    const path = `/gap-assessments/items/${itemId}/evidence`
    if (data instanceof FormData) {
        return apiPostFormData(path, data, authStore)
    }
    return apiPost(path, data, authStore)
}

export async function setGapItemInterviewees(
    authStore: AuthStore,
    itemId: string,
    interviewees: { jobRoleId?: string | null; roleText?: string | null; count?: number; note?: string | null }[],
) {
    return apiPut(
        `/gap-assessments/items/${itemId}/interviewees`,
        { interviewees },
        authStore,
    )
}

export async function listGapScales(authStore: AuthStore) {
    return apiGet<GapScale[]>('/gap-assessments/scales', authStore)
}

export async function listGapTemplates(authStore: AuthStore) {
    return apiGet<GapTemplate[]>('/gap-assessments/templates', authStore)
}

export async function getGapTemplate(authStore: AuthStore, id: string) {
    return apiGet<GapTemplate>(`/gap-assessments/templates/${id}`, authStore)
}

export async function listGapQuestions(authStore: AuthStore, templateId: string) {
    return apiGet<GapQuestion[]>(`/gap-assessments/templates/${templateId}/questions`, authStore)
}

export async function copyGapTemplate(authStore: AuthStore, id: string) {
    return apiPost<GapTemplate>(`/gap-assessments/templates/${id}/copy`, {}, authStore)
}