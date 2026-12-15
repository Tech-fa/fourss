import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import { getOrgUnits } from '@/components/common/endpoints'

export const LEGAL_ERROR_I18N_PREFIX = 'errors.legal'

type AuthStore = ReturnType<typeof useAuthStore>

export type LegalJurisdiction = 'federal' | 'ontario' | 'municipal'

export type LegalInstrumentType =
    | 'act'
    | 'regulation'
    | 'code'
    | 'standard'
    | 'permit'
    | 'order'
    | 'contract'
    | 'collective_agreement'
    | 'corporate_standard'

export type LegalApplicability = 'applicable' | 'partly' | 'not_applicable'

export type LegalInstrument = {
    id: string
    jurisdiction: LegalJurisdiction
    instrumentType: LegalInstrumentType
    title: string
    citation: string
    issuer?: string | null
    sourceUrl?: string | null
    versionLabel?: string | null
    effectiveDate?: number | null
    notes?: string | null
    requirementCount?: number
    visibleRequirementCount?: number
}

export type LegalTopic = {
    id: string
    name: string
    sortOrder: number
}

export type RequirementSiteRow = {
    id?: string
    siteId: string
    siteAreaId?: string | null
    site?: { id: string; name: string }
    siteArea?: { id: string; name: string } | null
}

export type LegalRequirement = {
    id: string
    instrumentId: string
    section: string
    summary: string
    topicId: string
    applicability: LegalApplicability
    applicabilityRationale?: string | null
    allSites: boolean
    ownerId: string
    teamId: number
    complianceMethod?: string | null
    evidenceExpected?: string | null
    createdAt?: number
    updatedAt?: number
    instrument?: LegalInstrument
    topic?: LegalTopic
    owner?: { id: string; name?: string; fname?: string; lname?: string }
    sites?: RequirementSiteRow[]
    jobRoles?: { id: string; jobRoleId: string; jobRole?: { id: string; name: string } }[]
}

export type LegalRequirementSummary = {
    id: string
    section: string
    summary: string
    instrumentId: string
    instrumentTitle: string
    instrumentCitation: string
}

export type ResolvedLegalLink = {
    recordType: string
    recordId: string
    title: string
    link: string
}

export type LegalRequirementLinksResponse = {
    links: ResolvedLegalLink[]
    hiddenCount: number
}

export type Paginated<T> = {
    data: T[]
    currentPage: number
    totalCount: number
    perPage: number
}

export type RequirementSiteInput = {
    siteId: string
    siteAreaId?: string | null
}

export type CreateInstrumentPayload = {
    jurisdiction: LegalJurisdiction
    instrumentType: LegalInstrumentType
    title: string
    citation: string
    issuer?: string
    sourceUrl?: string
    versionLabel?: string
    effectiveDate?: number
    notes?: string
}

export type UpdateInstrumentPayload = Partial<CreateInstrumentPayload> & {
    sourceUrl?: string | null
    versionLabel?: string | null
    effectiveDate?: number | null
    notes?: string | null
}

export type CreateRequirementPayload = {
    instrumentId: string
    section: string
    summary: string
    topicId: string
    applicability: LegalApplicability
    applicabilityRationale?: string
    allSites?: boolean
    sites?: RequirementSiteInput[]
    jobRoleIds?: string[]
    ownerId: string
    teamId: number
    complianceMethod?: string
    evidenceExpected?: string
}

export type UpdateRequirementPayload = Partial<
    Omit<CreateRequirementPayload, 'instrumentId'>
> & {
    applicabilityRationale?: string | null
    complianceMethod?: string | null
    evidenceExpected?: string | null
}

export type RequirementListFilters = {
    instrumentId?: string
    jurisdiction?: LegalJurisdiction
    instrumentType?: LegalInstrumentType
    topicId?: string
    siteId?: string
    siteAreaId?: string
    jobRoleId?: string
    applicability?: LegalApplicability
    ownerId?: string
    teamId?: number
    search?: string
    page?: number
    perPage?: number
}

function queryString(params: Record<string, string | number | undefined>) {
    const sp = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== '') sp.set(key, String(value))
    }
    const q = sp.toString()
    return q ? `?${q}` : ''
}

export const listInstruments = (
    auth: AuthStore,
    filters?: { page?: number; perPage?: number; search?: string },
) =>
    apiGet<Paginated<LegalInstrument>>(
        `/legal/instruments${queryString(filters ?? {})}`,
        auth,
    )

export const getInstrument = (id: string, auth: AuthStore) =>
    apiGet<LegalInstrument>(`/legal/instruments/${id}`, auth)

export const createInstrument = (data: CreateInstrumentPayload, auth: AuthStore) =>
    apiPost('/legal/instruments', data, auth)

export const updateInstrument = (id: string, data: UpdateInstrumentPayload, auth: AuthStore) =>
    apiPut(`/legal/instruments/${id}`, data, auth)

export const deleteInstrument = (id: string, auth: AuthStore) =>
    apiDelete(`/legal/instruments/${id}`, auth)

export const listRequirements = (auth: AuthStore, filters?: RequirementListFilters) =>
    apiGet<Paginated<{ id: string }>>(
        `/legal/requirements${queryString(filters ?? {})}`,
        auth,
    )

export const getRequirement = (id: string, auth: AuthStore) =>
    apiGet<LegalRequirement>(`/legal/requirements/${id}`, auth)

export const createRequirement = (data: CreateRequirementPayload, auth: AuthStore) =>
    apiPost<{ id: string }>('/legal/requirements', data, auth)

export const updateRequirement = (id: string, data: UpdateRequirementPayload, auth: AuthStore) =>
    apiPut<{ id: string }>(`/legal/requirements/${id}`, data, auth)

export const deleteRequirement = (id: string, auth: AuthStore) =>
    apiDelete(`/legal/requirements/${id}`, auth)

export const getRequirementLinks = (id: string, auth: AuthStore) =>
    apiGet<LegalRequirementLinksResponse>(`/legal/requirements/${id}/links`, auth)

export const replaceRequirementLinks = (
    id: string,
    links: { recordType: string; recordId: string }[],
    auth: AuthStore,
) => apiPut<LegalRequirementLinksResponse>(`/legal/requirements/${id}/links`, { links }, auth)

export const requirementsByRecord = (
    recordType: string,
    recordId: string,
    auth: AuthStore,
) =>
    apiGet<LegalRequirementSummary[]>(
        `/legal/requirements/by-record${queryString({ recordType, recordId })}`,
        auth,
    )

export const listTopics = (auth: AuthStore) => apiGet<LegalTopic[]>('/legal/topics', auth)

export const createTopic = (data: { name: string; sortOrder?: number }, auth: AuthStore) =>
    apiPost<LegalTopic>('/legal/topics', data, auth)

export const updateTopic = (
    id: string,
    data: { name?: string; sortOrder?: number },
    auth: AuthStore,
) => apiPut<LegalTopic>(`/legal/topics/${id}`, data, auth)

export const deleteTopic = (id: string, auth: AuthStore) => apiDelete(`/legal/topics/${id}`, auth)

export const listLinkTypes = (auth: AuthStore) => apiGet<string[]>('/legal/link-types', auth)

export const getLegalRequirementTeams = (auth: AuthStore) =>
    getOrgUnits('legal_requirements', auth)

export type LegalPackStatus = {
    packId: string
    packVersion: string
    sectors: string[]
    loaded: number
    pending: number
    accepted: number
    rejected: number
}

export type PendingPackRow = {
    id: string
    section: string
    summary: string
    sector: string | null
    reviewNote: string | null
    topicId: string
    topicName: string
    instrumentTitle?: string
    instrumentCitation?: string
}

export const listLegalPacks = (auth: AuthStore) =>
    apiGet<LegalPackStatus[]>('/legal/packs', auth)

export const loadOntarioPack = (
    sectors: Array<'industrial' | 'construction'>,
    auth: AuthStore,
) => apiPost<{ instrumentsInserted: number; requirementsInserted: number }>(
    '/legal/packs/ontario/load',
    { sectors },
    auth,
)

export const listPendingRequirements = (auth: AuthStore) =>
    apiGet<
        Array<{
            instrument: LegalInstrument
            requirements: PendingPackRow[]
        }>
    >('/legal/requirements/pending', auth)

export const acceptPackRequirement = (
    id: string,
    data: UpdateRequirementPayload,
    auth: AuthStore,
) => apiPost<{ id: string }>(`/legal/requirements/${id}/accept`, data, auth)

export const rejectPackRequirement = (
    id: string,
    data: { reason: string },
    auth: AuthStore,
) => apiPost<{ id: string }>(`/legal/requirements/${id}/reject`, data, auth)

export const returnPackRequirementToPending = (id: string, auth: AuthStore) =>
    apiPost<{ id: string }>(`/legal/requirements/${id}/return-to-pending`, {}, auth)