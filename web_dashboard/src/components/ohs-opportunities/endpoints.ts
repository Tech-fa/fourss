import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const OHS_OPPORTUNITY_ERROR_I18N_PREFIX = 'errors.ohs_opportunity'

type AuthStore = ReturnType<typeof useAuthStore>

export enum OhsOpportunityBenefitLevel {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
}

export enum OhsOpportunityStatus {
    IDENTIFIED = 'identified',
    APPROVED = 'approved',
    IN_PROGRESS = 'in_progress',
    REALIZED = 'realized',
    NOT_PURSUED = 'not_pursued',
}

export type OhsOpportunity = {
    id: string
    title: string
    description?: string | null
    benefit: string
    benefitLevel: OhsOpportunityBenefitLevel
    ownerId: string
    owner?: { id: string; fname?: string; lname?: string }
    teamId: number
    riskAssessmentId?: string | null
    targetDate?: number | null
    status: OhsOpportunityStatus
    statusReason?: string | null
    closedAt?: number | null
    createdById: string
    createdAt: number
    updatedAt: number
}

export type OhsOpportunityListResponse = {
    data: OhsOpportunity[]
    currentPage: number
    perPage: number
    totalCount: number
}

export type CreateOhsOpportunityPayload = {
    title: string
    description?: string
    benefit: string
    benefitLevel: OhsOpportunityBenefitLevel
    ownerId: string
    teamId: number
    riskAssessmentId?: string
    targetDate?: number
}

export async function listOhsOpportunities(
    auth: AuthStore,
    params: Record<string, string | number | undefined>
): Promise<OhsOpportunityListResponse> {
    return apiGet<OhsOpportunityListResponse>('/ohs-opportunities', auth, params)
}

export async function getOhsOpportunity(
    auth: AuthStore,
    id: string
): Promise<OhsOpportunity> {
    return apiGet<OhsOpportunity>(`/ohs-opportunities/${id}`, auth)
}

export async function createOhsOpportunity(
    auth: AuthStore,
    payload: CreateOhsOpportunityPayload
): Promise<OhsOpportunity> {
    return apiPost<OhsOpportunity>('/ohs-opportunities', payload, auth)
}

export async function updateOhsOpportunity(
    auth: AuthStore,
    id: string,
    payload: CreateOhsOpportunityPayload
): Promise<OhsOpportunity> {
    return apiPut<OhsOpportunity>(`/ohs-opportunities/${id}`, payload, auth)
}

export async function updateOhsOpportunityStatus(
    auth: AuthStore,
    id: string,
    status: OhsOpportunityStatus,
    statusReason?: string
): Promise<{ id: string }> {
    return apiPut<{ id: string }>(
        `/ohs-opportunities/${id}/status`,
        { status, statusReason },
        auth
    )
}

export async function deleteOhsOpportunity(
    auth: AuthStore,
    id: string
): Promise<{ id: string }> {
    return apiDelete<{ id: string }>(`/ohs-opportunities/${id}`, auth)
}