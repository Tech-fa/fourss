import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import { formatApiErrorMessage, parseApiErrorBody } from '@/util/util'
import type { useAuthStore } from '@/stores/auth'

export const PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX = 'errors.psychosocial_survey' as const

export function formatPsySurveyError(
    data: unknown,
    t: (key: string, ...args: unknown[]) => string
): string {
    const body = parseApiErrorBody(data) as { code?: string; message?: string; key?: string } | null
    if (body?.code) {
        const path = `${PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX}.${body.code}`
        const translated = t(path)
        if (translated !== path) return translated
    }
    if (body?.message) {
        const path = `errors.${body.message}`
        const translated = t(path)
        if (translated !== path) return translated
    }
    return formatApiErrorMessage(data, t, PSYCHOSOCIAL_SURVEY_ERROR_I18N_PREFIX)
}

type AuthStore = ReturnType<typeof useAuthStore>

export type PsySurveyStatus = 'draft' | 'open' | 'closed'

export type PsyTemplateSummary = {
    id: string
    name: string
    description?: string | null
    createdAt: number
    updatedAt: number
}

export type PsyQuestion = {
    id?: string
    code: string
    text: string
    reverse: boolean
    sortOrder?: number
}

export type PsyDimension = {
    id?: string
    code: string
    name: string
    hazardTypeId: string
    hazardType?: { id: string; name: string }
    adverseThreshold: number
    questions: PsyQuestion[]
    sortOrder?: number
}

export type PsyTemplate = PsyTemplateSummary & {
    dimensions: PsyDimension[]
}

export type PsyAudience = {
    teamId?: number
    siteId?: number
}

export type PsySurvey = {
    id: string
    templateId: string
    title: string
    opensAt: number
    closesAt: number
    status: PsySurveyStatus
    minGroupSize: number
    audiences: PsyAudience[]
    template?: PsyTemplateSummary
    createdAt: number
    updatedAt: number
}

export type PsySignal = {
    id: string
    surveyId: string
    dimensionId: string
    hazardTypeId: string
    groupKind: 'site' | 'team'
    siteId: number | null
    teamId: number | null
    indexValue: string
    responseCount: number
    createdAt: number
    survey?: { id: string; title: string }
    dimension?: { id: string; code: string; name: string }
    hazardType?: { id: string; name: string }
}

export type PsyAssessmentSignalLink = {
    id: string
    riskAssessmentId: string
    signalId: string
    signal: PsySignal
}

export type PsyInvitation = {
    id: string
    surveyId: string
    responded: boolean
    survey: PsySurvey
}

export type PsySurveyQuestionsPayload = {
    surveyId: string
    title: string
    dimensions: Array<{
        id: string
        code: string
        name: string
        questions: Array<{ id: string; code: string; reverse: boolean }>
    }>
    teamChoiceRequired: boolean
    eligibleTeamIds: number[]
}

export type PsyResultsPayload = {
    suppressed: boolean
    groups: Array<{
        group: { kind: 'site' | 'team'; siteId: number | null; teamId: number | null }
        suppressed: boolean
        responseCount?: number
        dimensions?: Array<{
            dimensionId: string
            code: string
            name: string
            index?: number
            responseCount?: number
        }>
    }>
}

export type CreatePsyTemplatePayload = {
    name: string
    description?: string
    dimensions: Array<{
        code: string
        name: string
        hazardTypeId: string
        adverseThreshold: number
        questions: Array<{ code: string; text: string; reverse: boolean; sortOrder?: number }>
        sortOrder?: number
    }>
}

export type CreatePsySurveyPayload = {
    templateId: string
    title: string
    opensAt: number
    closesAt: number
    minGroupSize?: number
    audiences: PsyAudience[]
}

export type SubmitPsyResponsePayload = {
    teamId?: number
    answers: Array<{ questionId: string; value: number }>
}

export function listPsyTemplates(auth: AuthStore) {
    return apiGet<PsyTemplateSummary[]>('psychosocial-surveys/templates', auth)
}

export function getPsyTemplate(id: string, auth: AuthStore) {
    return apiGet<PsyTemplate>(`psychosocial-surveys/templates/${id}`, auth)
}

export function createPsyTemplate(body: CreatePsyTemplatePayload, auth: AuthStore) {
    return apiPost<{ id: string }>('psychosocial-surveys/templates', body, auth)
}

export function updatePsyTemplate(id: string, body: CreatePsyTemplatePayload, auth: AuthStore) {
    return apiPut<{ id: string }>(`psychosocial-surveys/templates/${id}`, body, auth)
}

export function deletePsyTemplate(id: string, auth: AuthStore) {
    return apiDelete<{ id: string }>(`psychosocial-surveys/templates/${id}`, auth)
}

export function copyPsyTemplate(id: string, auth: AuthStore) {
    return apiPost<{ id: string }>(`psychosocial-surveys/templates/${id}/copy`, {}, auth)
}

export function listPsySurveys(auth: AuthStore) {
    return apiGet<PsySurvey[]>('psychosocial-surveys', auth)
}

export function getPsySurvey(id: string, auth: AuthStore) {
    return apiGet<PsySurvey>(`psychosocial-surveys/${id}`, auth)
}

export function createPsySurvey(body: CreatePsySurveyPayload, auth: AuthStore) {
    return apiPost<{ id: string }>('psychosocial-surveys', body, auth)
}

export function updatePsySurvey(id: string, body: CreatePsySurveyPayload, auth: AuthStore) {
    return apiPut<{ id: string }>(`psychosocial-surveys/${id}`, body, auth)
}

export function deletePsySurvey(id: string, auth: AuthStore) {
    return apiDelete<{ id: string }>(`psychosocial-surveys/${id}`, auth)
}

export function openPsySurvey(id: string, auth: AuthStore) {
    return apiPost<{ id: string }>(`psychosocial-surveys/${id}/open`, {}, auth)
}

export function closePsySurvey(id: string, auth: AuthStore) {
    return apiPost<{ id: string }>(`psychosocial-surveys/${id}/close`, {}, auth)
}

export function getPsySurveyResults(id: string, groupBy: 'site' | 'team', auth: AuthStore) {
    return apiGet<PsyResultsPayload>(`psychosocial-surveys/${id}/results`, auth, { groupBy })
}

export function listPsySignals(
    auth: AuthStore,
    params: { hazardTypeId?: string; teamId?: number; siteId?: number } = {},
) {
    return apiGet<PsySignal[]>('psychosocial-surveys/signals', auth, params)
}

export function listMyPsySurveys(auth: AuthStore) {
    return apiGet<PsyInvitation[]>('me/surveys', auth)
}

export function getSurveyQuestionsForRespondent(surveyId: string, auth: AuthStore) {
    return apiGet<PsySurveyQuestionsPayload>(`surveys/${surveyId}/questions`, auth)
}

export function submitSurveyResponse(surveyId: string, body: SubmitPsyResponsePayload, auth: AuthStore) {
    return apiPost<{ id: string }>(`surveys/${surveyId}/responses`, body, auth)
}

export function listAssessmentSurveySignals(assessmentId: string, auth: AuthStore) {
    return apiGet<PsyAssessmentSignalLink[]>(`risks/assessments/${assessmentId}/survey-signals`, auth)
}

export function listAssessmentSurveyInputs(assessmentId: string, auth: AuthStore) {
    return apiGet<PsySignal[]>(`risks/assessments/${assessmentId}/survey-inputs`, auth)
}

export function linkAssessmentSurveySignal(assessmentId: string, signalId: string, auth: AuthStore) {
    return apiPost<{ riskAssessmentId: string; signalId: string }>(
        `risks/assessments/${assessmentId}/survey-signals/${signalId}`,
        {},
        auth,
    )
}

export function unlinkAssessmentSurveySignal(assessmentId: string, signalId: string, auth: AuthStore) {
    return apiDelete<{ riskAssessmentId: string; signalId: string }>(
        `risks/assessments/${assessmentId}/survey-signals/${signalId}`,
        auth,
    )
}