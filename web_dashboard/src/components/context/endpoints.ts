import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const ORGANIZATION_ERROR_I18N_PREFIX = 'errors.organization'
export const ISSUES_ERROR_I18N_PREFIX = 'errors.issues'
export const INTERESTED_PARTIES_ERROR_I18N_PREFIX = 'errors.interested_parties'

/** Singleton OH&S scope row id (clause evidence record). */
export const OHS_SCOPE_RECORD_ID = 'b0000000-0000-4000-8000-000000000001'

type AuthStore = ReturnType<typeof useAuthStore>

export type WsibRateGroup = {
    number: string
    description: string
}

export type OrganizationShift = {
    name: string
    startTime: string
    endTime: string
    days: string[]
    workers: number
}

export enum OrganizationRiskComplexity {
    HIGH = 'high',
    MEDIUM = 'medium',
    LOW = 'low',
}

export type ActiveSiteSummary = {
    id: string
    name: string
    code: string | null
}

export type OrganizationProfile = {
    id: string
    legalName: string
    operatingName: string | null
    wsibFirmNumber: string | null
    wsibRateGroups: WsibRateGroup[] | null
    effectiveHeadcount: number | null
    headcountAsOf: number | null
    shifts: OrganizationShift[] | null
    sector: string | null
    naicsCode: string | null
    riskComplexity: OrganizationRiskComplexity | null
    mainContactUserId: string | null
    activeSites: ActiveSiteSummary[]
    updatedAt: number
}

export type UpdateOrganizationProfilePayload = {
    legalName: string
    operatingName?: string | null
    wsibFirmNumber?: string | null
    wsibRateGroups?: WsibRateGroup[] | null
    effectiveHeadcount?: number | null
    headcountAsOf?: number | null
    shifts?: OrganizationShift[] | null
    sector?: string | null
    naicsCode?: string | null
    riskComplexity?: OrganizationRiskComplexity | null
    mainContactUserId?: string | null
}

export type ScopeExclusion = {
    description: string
    justification: string
}

export type PublishedDocumentVersion = {
    id: string
    versionNumber: number
}

export type OhsScope = {
    id: string
    statement: string
    activities: string
    boundaries: string | null
    exclusions: ScopeExclusion[] | null
    documentId: string | null
    siteIds: string[]
    publishedVersion: PublishedDocumentVersion | null
    noPublishedVersion: boolean
    updatedAt: number
}

export type UpdateOhsScopePayload = {
    statement: string
    activities: string
    boundaries?: string | null
    exclusions?: ScopeExclusion[] | null
    documentId?: string | null
    siteIds: string[]
}

export enum ContextIssueKind {
    ISSUE = 'issue',
    CLIMATE_CHANGE_DETERMINATION = 'climate_change_determination',
}

export enum ContextIssueType {
    INTERNAL = 'internal',
    EXTERNAL = 'external',
}

export enum ContextIssueCategory {
    POLITICAL = 'political',
    ECONOMIC = 'economic',
    SOCIAL = 'social',
    TECHNOLOGICAL = 'technological',
    LEGAL = 'legal',
    ENVIRONMENTAL = 'environmental',
    ORGANIZATIONAL = 'organizational',
    WORKFORCE = 'workforce',
    OTHER = 'other',
}

export enum ContextIssueEffect {
    RISK = 'risk',
    OPPORTUNITY = 'opportunity',
    BOTH = 'both',
    NEUTRAL = 'neutral',
}

export enum ContextRegisterStatus {
    ACTIVE = 'active',
    ARCHIVED = 'archived',
}

export type UserRef = {
    id: string
    fname?: string
    lname?: string
}

export type ContextIssue = {
    id: string
    teamId: number
    kind: ContextIssueKind
    title: string
    description: string
    issueType: ContextIssueType | null
    category: ContextIssueCategory | null
    effect: ContextIssueEffect | null
    climateRelevant: boolean | null
    ownerId: string
    owner?: UserRef
    reviewDate: number
    status: ContextRegisterStatus
    createdById: string
    createdAt: number
    updatedAt: number
}

export type ContextIssueListResponse = {
    data: ContextIssue[]
    currentPage: number
    totalCount: number
    perPage: number
}

export type CreateContextIssuePayload = {
    teamId: number
    kind: ContextIssueKind
    title: string
    description: string
    issueType?: ContextIssueType | null
    category?: ContextIssueCategory | null
    effect?: ContextIssueEffect | null
    climateRelevant?: boolean | null
    ownerId: string
    reviewDate: number
    status?: ContextRegisterStatus
}

export type UpdateContextIssuePayload = CreateContextIssuePayload

export enum InterestedPartyType {
    INTERNAL = 'internal',
    EXTERNAL = 'external',
}

export enum InterestedPartyCategory {
    WORKERS = 'workers',
    WORKER_REPRESENTATIVES = 'worker_representatives',
    JHSC = 'jhsc',
    MANAGEMENT = 'management',
    CONTRACTORS = 'contractors',
    SUPPLIERS = 'suppliers',
    CUSTOMERS = 'customers',
    REGULATORS = 'regulators',
    INSURERS = 'insurers',
    UNIONS = 'unions',
    COMMUNITY = 'community',
    EMERGENCY_SERVICES = 'emergency_services',
    OTHER = 'other',
}

export enum LegalRequirementStatus {
    YES = 'yes',
    NO = 'no',
    COULD_BECOME = 'could_become',
}

export type InterestedParty = {
    id: string
    teamId: number
    name: string
    partyType: InterestedPartyType
    category: InterestedPartyCategory
    needsExpectations: string
    legalRequirement: LegalRequirementStatus
    howAddressed: string | null
    ownerId: string
    owner?: UserRef
    reviewDate: number
    status: ContextRegisterStatus
    createdById: string
    createdAt: number
    updatedAt: number
}

export type InterestedPartyListResponse = {
    data: InterestedParty[]
    currentPage: number
    totalCount: number
    perPage: number
}

export type CreateInterestedPartyPayload = {
    teamId: number
    name: string
    partyType: InterestedPartyType
    category: InterestedPartyCategory
    needsExpectations: string
    legalRequirement: LegalRequirementStatus
    howAddressed?: string | null
    ownerId: string
    reviewDate: number
    status?: ContextRegisterStatus
}

export type UpdateInterestedPartyPayload = CreateInterestedPartyPayload

const buildQuery = (params: Record<string, string | number | undefined>) => {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== '') {
            search.set(key, String(value))
        }
    }
    const q = search.toString()
    return q ? `?${q}` : ''
}

export const getOrganizationProfile = (authStore: AuthStore) =>
    apiGet<OrganizationProfile>('/organization/profile', authStore)

export const updateOrganizationProfile = (
    payload: UpdateOrganizationProfilePayload,
    authStore: AuthStore
) => apiPut<OrganizationProfile>('/organization/profile', payload, authStore)

export const getOhsScope = (authStore: AuthStore) =>
    apiGet<OhsScope>('/organization/scope', authStore)

export const updateOhsScope = (payload: UpdateOhsScopePayload, authStore: AuthStore) =>
    apiPut<OhsScope>('/organization/scope', payload, authStore)

export const getContextIssues = (
    authStore: AuthStore,
    filters?: {
        page?: number
        perPage?: number
        search?: string
        teamId?: number
        kind?: ContextIssueKind
        status?: ContextRegisterStatus
    }
) => {
    const query = buildQuery({
        page: filters?.page,
        perPage: filters?.perPage,
        search: filters?.search,
        teamId: filters?.teamId,
        kind: filters?.kind,
        status: filters?.status,
    })
    return apiGet<ContextIssueListResponse>(`/context/issues${query}`, authStore)
}

export const getContextIssue = (id: string, authStore: AuthStore) =>
    apiGet<ContextIssue>(`/context/issues/${id}`, authStore)

export const createContextIssue = (payload: CreateContextIssuePayload, authStore: AuthStore) =>
    apiPost<ContextIssue>('/context/issues', payload, authStore)

export const updateContextIssue = (
    id: string,
    payload: UpdateContextIssuePayload,
    authStore: AuthStore
) => apiPut<ContextIssue>(`/context/issues/${id}`, payload, authStore)

export const deleteContextIssue = (id: string, authStore: AuthStore) =>
    apiDelete<{ id: string }>(`/context/issues/${id}`, authStore)

export const getInterestedParties = (
    authStore: AuthStore,
    filters?: {
        page?: number
        perPage?: number
        search?: string
        teamId?: number
        status?: ContextRegisterStatus
    }
) => {
    const query = buildQuery({
        page: filters?.page,
        perPage: filters?.perPage,
        search: filters?.search,
        teamId: filters?.teamId,
        status: filters?.status,
    })
    return apiGet<InterestedPartyListResponse>(`/context/interested-parties${query}`, authStore)
}

export const getInterestedParty = (id: string, authStore: AuthStore) =>
    apiGet<InterestedParty>(`/context/interested-parties/${id}`, authStore)

export const createInterestedParty = (
    payload: CreateInterestedPartyPayload,
    authStore: AuthStore
) => apiPost<InterestedParty>('/context/interested-parties', payload, authStore)

export const updateInterestedParty = (
    id: string,
    payload: UpdateInterestedPartyPayload,
    authStore: AuthStore
) => apiPut<InterestedParty>(`/context/interested-parties/${id}`, payload, authStore)

export const deleteInterestedParty = (id: string, authStore: AuthStore) =>
    apiDelete<{ id: string }>(`/context/interested-parties/${id}`, authStore)