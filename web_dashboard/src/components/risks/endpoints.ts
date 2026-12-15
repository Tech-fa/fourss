import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import type {
    PaginatedResponse,
    Risk,
    RiskAssessment,
    RiskControl
} from '@/util/interfaces'
import { getOrgUnits } from '@/components/common/endpoints'

export const RISKS_ERROR_I18N_PREFIX = 'errors.risk'

type AuthStore = ReturnType<typeof useAuthStore>

export const getRiskSettings = (authStore: AuthStore, teamId?: number) => {
    const query = teamId != null ? `?teamId=${teamId}` : ''
    return apiGet(`/risks/settings${query}`, authStore)
}

export const getRiskSetting = (id: string, authStore: AuthStore) =>
    apiGet(`/risks/settings/${id}`, authStore)

export const createRiskSetting = (data: Record<string, unknown>, authStore: AuthStore) =>
    apiPost('/risks/settings', data, authStore)

export const updateRiskSetting = (id: string, data: Record<string, unknown>, authStore: AuthStore) =>
    apiPut(`/risks/settings/${id}`, data, authStore)

export const deleteRiskSetting = (id: string, authStore: AuthStore) =>
    apiDelete(`/risks/settings/${id}`, authStore)

export const getRiskFactors = (authStore: AuthStore) => apiGet('/risks/factors', authStore)

export const getRiskFactor = (id: string, authStore: AuthStore) =>
    apiGet(`/risks/factors/${id}`, authStore)

export const createRiskFactor = (data: Record<string, unknown>, authStore: AuthStore) =>
    apiPost('/risks/factors', data, authStore)

export const updateRiskFactor = (id: string, data: Record<string, unknown>, authStore: AuthStore) =>
    apiPut(`/risks/factors/${id}`, data, authStore)

export const deleteRiskFactor = (id: string, authStore: AuthStore) =>
    apiDelete(`/risks/factors/${id}`, authStore)

export const getRiskRanges = (authStore: AuthStore) => apiGet('/risks/ranges', authStore)

export const createRiskRange = (data: Record<string, unknown>, authStore: AuthStore) =>
    apiPost('/risks/ranges', data, authStore)

export const updateRiskRange = (id: string, data: Record<string, unknown>, authStore: AuthStore) =>
    apiPut(`/risks/ranges/${id}`, data, authStore)

export const deleteRiskRange = (id: string, authStore: AuthStore) =>
    apiDelete(`/risks/ranges/${id}`, authStore)

export const getRiskActivities = (authStore: AuthStore, teamId?: number) => {
    const query = teamId != null ? `?teamId=${teamId}` : ''
    return apiGet(`/risks/activities${query}`, authStore)
}

export const getRiskTypes = (authStore: AuthStore) => apiGet('/risks/types', authStore)

export const getRiskAssessments = (
    authStore: AuthStore,
    params: Record<string, string | number | undefined> = {}
) => {
    const search = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') search.set(key, String(value))
    })
    const q = search.toString()
    return apiGet<PaginatedResponse<RiskAssessment>>(`/risks/assessments${q ? `?${q}` : ''}`, authStore)
}

export const getRiskAssessment = (id: string, authStore: AuthStore) =>
    apiGet<RiskAssessment>(`/risks/assessments/${id}`, authStore)

export const createRiskAssessment = (data: Record<string, unknown>, authStore: AuthStore) =>
    apiPost<RiskAssessment>('/risks/assessments', data, authStore)

export const updateRiskAssessment = (id: string, data: Record<string, unknown>, authStore: AuthStore) =>
    apiPut(`/risks/assessments/${id}`, data, authStore)

export const deleteRiskAssessment = (id: string, authStore: AuthStore) =>
    apiDelete(`/risks/assessments/${id}`, authStore)

export const getAssessmentRisks = (
    assessmentId: string,
    authStore: AuthStore,
    params: Record<string, string | number | undefined> = {}
) => {
    const search = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') search.set(key, String(value))
    })
    const q = search.toString()
    return apiGet<PaginatedResponse<Risk>>(
        `/risks/assessments/${assessmentId}/risks${q ? `?${q}` : ''}`,
        authStore
    )
}

export const getRisk = (assessmentId: string, riskId: string, authStore: AuthStore) =>
    apiGet<Risk>(`/risks/assessments/${assessmentId}/risks/${riskId}`, authStore)

export type RpnAssignStage = 'inherent' | 'current' | 'residual' | 'initial'

export const assignRiskRpn = (
    assessmentId: string,
    riskId: string,
    body: { type: RpnAssignStage; scaleIds: string[]; score?: number },
    authStore: AuthStore
) => apiPut(`/risks/assessments/${assessmentId}/risks/${riskId}/rpn`, body, authStore)

export const listRiskControls = (
    assessmentId: string,
    riskId: string,
    authStore: AuthStore
) =>
    apiGet<RiskControl[]>(
        `/risks/assessments/${assessmentId}/risks/${riskId}/controls`,
        authStore
    )

export const createRiskControl = (
    assessmentId: string,
    riskId: string,
    body: {
        description: string
        hierarchyLevel: string
        legalRequirementIds?: string[]
    },
    authStore: AuthStore
) =>
    apiPost<RiskControl>(
        `/risks/assessments/${assessmentId}/risks/${riskId}/controls`,
        body,
        authStore
    )

export const updateRiskControl = (
    assessmentId: string,
    riskId: string,
    controlId: string,
    body: {
        description?: string
        hierarchyLevel?: string
        legalRequirementIds?: string[]
    },
    authStore: AuthStore
) =>
    apiPut<RiskControl>(
        `/risks/assessments/${assessmentId}/risks/${riskId}/controls/${controlId}`,
        body,
        authStore
    )

export const deleteRiskControl = (
    assessmentId: string,
    riskId: string,
    controlId: string,
    authStore: AuthStore
) =>
    apiDelete(
        `/risks/assessments/${assessmentId}/risks/${riskId}/controls/${controlId}`,
        authStore
    )

export const getRiskTeams = (authStore: AuthStore) => getOrgUnits('risk_assessments', authStore)