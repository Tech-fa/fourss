import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import type { PaginatedResponse } from '@/util/interfaces'

export const SITES_ERROR_I18N_PREFIX = 'errors.sites'

export type SiteSummary = {
    id: string
    name: string
    code?: string | null
    areas?: { id: string; name: string }[]
}

export type SiteType =
    | 'office'
    | 'plant'
    | 'warehouse'
    | 'construction_project'
    | 'telework'
    | 'other'

export type SiteArea = {
    id: string
    name: string
    description?: string | null
    active: boolean
}

export type Site = {
    id: string
    name: string
    code: string | null
    type: SiteType
    addressLine1: string | null
    addressLine2: string | null
    city: string | null
    province: string
    postalCode: string | null
    country: string
    timeZone: string
    activeFrom: number | null
    activeTo: number | null
    ownerUserId: string | null
    isMainOffice: boolean
    createdAt: number
    updatedAt: number
    areas?: SiteArea[]
}

export type SiteListResponse = PaginatedResponse<Site>

export type CreateSitePayload = {
    name: string
    code?: string | null
    type: SiteType
    addressLine1?: string | null
    addressLine2?: string | null
    city?: string | null
    province?: string
    postalCode?: string | null
    country?: string
    timeZone?: string
    activeFrom?: number | null
    activeTo?: number | null
    ownerUserId?: string | null
    isMainOffice?: boolean
}

export type UpdateSitePayload = CreateSitePayload

export type CreateSiteAreaPayload = {
    name: string
    description?: string | null
    active?: boolean
}

export type UpdateSiteAreaPayload = CreateSiteAreaPayload

type AuthStore = ReturnType<typeof useAuthStore>

export async function getSiteOptions(authStore?: AuthStore): Promise<SiteSummary[]> {
    if (!authStore) return []
    return apiGet<SiteSummary[]>('/sites/options', authStore)
}

export const getSites = (
    authStore: AuthStore,
    filters?: {
        page?: number
        perPage?: number
        search?: string
        type?: SiteType
        activeAt?: number
    }
) => {
    const params = new URLSearchParams()
    if (filters?.page) params.set('page', String(filters.page))
    if (filters?.perPage) params.set('perPage', String(filters.perPage))
    if (filters?.search) params.set('search', filters.search)
    if (filters?.type) params.set('type', filters.type)
    if (filters?.activeAt !== undefined) params.set('activeAt', String(filters.activeAt))
    const query = params.toString()
    return apiGet<SiteListResponse>(`/sites${query ? `?${query}` : ''}`, authStore)
}

export const getSite = (id: string, authStore: AuthStore) =>
    apiGet<Site>(`/sites/${id}`, authStore)

export const createSite = (data: CreateSitePayload, authStore: AuthStore) =>
    apiPost<Site>('/sites', data, authStore)

export const updateSite = (id: string, data: UpdateSitePayload, authStore: AuthStore) =>
    apiPut<Site>(`/sites/${id}`, data, authStore)

export const deleteSite = (id: string, authStore: AuthStore) =>
    apiDelete(`/sites/${id}`, authStore)

export const createSiteArea = (
    siteId: string,
    data: CreateSiteAreaPayload,
    authStore: AuthStore
) => apiPost<SiteArea>(`/sites/${siteId}/areas`, data, authStore)

export const updateSiteArea = (
    siteId: string,
    areaId: string,
    data: UpdateSiteAreaPayload,
    authStore: AuthStore
) => apiPut<SiteArea>(`/sites/${siteId}/areas/${areaId}`, data, authStore)

export const deleteSiteArea = (siteId: string, areaId: string, authStore: AuthStore) =>
    apiDelete(`/sites/${siteId}/areas/${areaId}`, authStore)