import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import { getOrgUnits } from '@/components/common/endpoints'

export const HAZARDS_ERROR_I18N_PREFIX = 'errors.hazard'

export type HazardType = {
    id: string
    name: string
    code?: string | null
    parentId?: string | null
    isSystem?: boolean
    /** @deprecated use isSystem */
    isDefault?: boolean
    children?: HazardType[]
}

export type Hazard = {
    id: string
    name: string
    description?: string | null
    hazardType: { id: string; name: string }
    teamId: number
    riskAssessments: { id: string; name: string }[]
}

export type HazardListResponse = {
    data: Hazard[]
    currentPage: number
    totalCount: number
    perPage: number
}

export type HazardTypeListResponse = {
    data: HazardType[]
    currentPage: number
    totalCount: number
    perPage: number
}

export type CreateHazardTypePayload = {
    name: string
    parentId?: string
}

export type UpdateHazardTypePayload = {
    id?: string
    name?: string
    parentId?: string | null
}

export type CreateHazardPayload = {
    name: string
    description?: string
    hazardTypeId: string
    teamId: number
    riskAssessmentIds?: string[]
}

export type UpdateHazardPayload = {
    id?: string
    name?: string
    description?: string
    hazardTypeId?: string
    teamId?: number
    riskAssessmentIds?: string[]
}

type AuthStore = ReturnType<typeof useAuthStore>

export const getHazardTypes = (
    authStore: AuthStore,
    filters?: {
        page?: number
        perPage?: number
        search?: string
        tree?: boolean
    }
) => {
    const params = new URLSearchParams()
    if (filters?.page) params.set('page', String(filters.page))
    if (filters?.perPage) params.set('perPage', String(filters.perPage))
    if (filters?.search) params.set('search', filters.search)
    if (filters?.tree) params.set('tree', 'true')
    const query = params.toString()
    return apiGet<HazardTypeListResponse>(`/hazards/types${query ? `?${query}` : ''}`, authStore)
}

export const getHazardTypeTree = (authStore: AuthStore) =>
    getHazardTypes(authStore, { tree: true })

export const createHazardType = (data: CreateHazardTypePayload, authStore: AuthStore) =>
    apiPost('/hazards/types', data, authStore)

export const updateHazardType = (id: string, data: UpdateHazardTypePayload, authStore: AuthStore) =>
    apiPut(`/hazards/types/${id}`, data, authStore)

export const deleteHazardType = (id: string, authStore: AuthStore) =>
    apiDelete(`/hazards/types/${id}`, authStore)

export const getHazards = (
    authStore: AuthStore,
    filters?: {
        page?: number
        perPage?: number
        search?: string
        hazardTypeId?: string
        teamId?: number
    }
) => {
    const params = new URLSearchParams()
    if (filters?.page) params.set('page', String(filters.page))
    if (filters?.perPage) params.set('perPage', String(filters.perPage))
    if (filters?.search) params.set('search', filters.search)
    if (filters?.hazardTypeId) params.set('hazardTypeId', filters.hazardTypeId)
    if (filters?.teamId !== undefined) params.set('teamId', String(filters.teamId))
    const query = params.toString()
    return apiGet<HazardListResponse>(`/hazards${query ? `?${query}` : ''}`, authStore)
}

export const getHazard = (id: string, authStore: AuthStore) =>
    apiGet<Hazard>(`/hazards/${id}`, authStore)

export const createHazard = (data: CreateHazardPayload, authStore: AuthStore) =>
    apiPost('/hazards', data, authStore)

export const updateHazard = (id: string, data: UpdateHazardPayload, authStore: AuthStore) =>
    apiPut(`/hazards/${id}`, data, authStore)

export const deleteHazard = (id: string, authStore: AuthStore) =>
    apiDelete(`/hazards/${id}`, authStore)

export const getHazardTeams = (authStore: AuthStore) => getOrgUnits('hazards', authStore)

export const getHazardOrgUnits = getHazardTeams