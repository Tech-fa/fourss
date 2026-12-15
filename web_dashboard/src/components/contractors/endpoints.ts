import { apiDelete, apiGet, apiPost, apiPostFormData, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const CONTRACTORS_ERROR_I18N_PREFIX = 'errors.contractors'

type AuthStore = ReturnType<typeof useAuthStore>

export type CertificateStatus = 'valid' | 'expiring' | 'expired' | 'missing'

export type ContractorCorStatus =
    | 'cor_certified'
    | 'iso_45001_certified'
    | 'other_equivalent'
    | 'in_progress'
    | 'none'
    | 'unknown'

export type ContractorPrequalificationResult =
    | 'not_assessed'
    | 'approved'
    | 'approved_with_conditions'
    | 'not_approved'

export type ContractorStatus = 'active' | 'inactive'

export type ContractorContact = {
    id: string
    name: string
    role: string | null
    email: string | null
    phone: string | null
    isPrimary: boolean
    createdAt: number
    updatedAt: number
}

export type ContractorSiteRef = { id: string; name: string }

export type Contractor = {
    id: string
    name: string
    legalName: string | null
    trade: string | null
    wsibAccountNumber: string | null
    wsibClearanceNumber: string | null
    wsibClearanceValidFrom: number | null
    wsibClearanceExpiresOn: number | null
    wsibClearanceFileId: string | null
    wsibCertificateStatus: CertificateStatus
    insurer: string | null
    insurancePolicyNumber: string | null
    insuranceLiabilityAmount: string | null
    insuranceExpiresOn: number | null
    insuranceFileId: string | null
    insuranceCertificateStatus: CertificateStatus
    corStatus: ContractorCorStatus
    corCertificateNumber: string | null
    corExpiresOn: number | null
    corFileId: string | null
    corCertificateStatus: CertificateStatus
    prequalificationResult: ContractorPrequalificationResult
    prequalifiedOn: number | null
    prequalificationNotes: string | null
    ownerId: string
    owner?: { id: string; fname?: string; lname?: string }
    status: ContractorStatus
    createdById: string
    createdAt: number
    updatedAt: number
    contacts?: ContractorContact[]
    sites?: ContractorSiteRef[]
    primaryContact?: ContractorContact | null
}

export type ContractorListParams = {
    page?: number
    perPage?: number
    search?: string
    siteId?: string
    prequalificationResult?: ContractorPrequalificationResult
    certificateStatus?: CertificateStatus
    status?: ContractorStatus
}

export type PaginatedContractors = {
    data: Contractor[]
    totalCount: number
    currentPage: number
    perPage: number
}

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

export async function listContractors(
    authStore: AuthStore,
    params: ContractorListParams = {},
): Promise<PaginatedContractors> {
    return apiGet<PaginatedContractors>(
        `/contractors${buildQuery(params as Record<string, string | number | undefined>)}`,
        authStore,
    )
}

export async function getContractor(authStore: AuthStore, id: string): Promise<Contractor> {
    return apiGet<Contractor>(`/contractors/${id}`, authStore)
}

export type ContractorPayload = {
    name: string
    legalName?: string | null
    trade?: string | null
    wsibAccountNumber?: string | null
    wsibClearanceNumber?: string | null
    wsibClearanceValidFrom?: number | null
    wsibClearanceExpiresOn?: number | null
    insurer?: string | null
    insurancePolicyNumber?: string | null
    insuranceLiabilityAmount?: string | null
    insuranceExpiresOn?: number | null
    corStatus?: ContractorCorStatus
    corCertificateNumber?: string | null
    corExpiresOn?: number | null
    prequalificationResult?: ContractorPrequalificationResult
    prequalifiedOn?: number | null
    prequalificationNotes?: string | null
    ownerId: string
    status?: ContractorStatus
}

export async function createContractor(
    authStore: AuthStore,
    payload: ContractorPayload,
): Promise<Contractor> {
    return apiPost<Contractor>('/contractors', payload, authStore)
}

export async function updateContractor(
    authStore: AuthStore,
    id: string,
    payload: ContractorPayload,
): Promise<Contractor> {
    return apiPut<Contractor>(`/contractors/${id}`, payload, authStore)
}

export async function deleteContractor(authStore: AuthStore, id: string): Promise<void> {
    return apiDelete(`/contractors/${id}`, authStore)
}

export type ContactPayload = {
    name: string
    role?: string | null
    email?: string | null
    phone?: string | null
    isPrimary?: boolean
}

export async function createContractorContact(
    authStore: AuthStore,
    contractorId: string,
    payload: ContactPayload,
): Promise<ContractorContact> {
    return apiPost<ContractorContact>(
        `/contractors/${contractorId}/contacts`,
        payload,
        authStore,
    )
}

export async function updateContractorContact(
    authStore: AuthStore,
    contractorId: string,
    contactId: string,
    payload: ContactPayload,
): Promise<ContractorContact> {
    return apiPut<ContractorContact>(
        `/contractors/${contractorId}/contacts/${contactId}`,
        payload,
        authStore,
    )
}

export async function deleteContractorContact(
    authStore: AuthStore,
    contractorId: string,
    contactId: string,
): Promise<void> {
    return apiDelete(`/contractors/${contractorId}/contacts/${contactId}`, authStore)
}

export async function setContractorSites(
    authStore: AuthStore,
    contractorId: string,
    siteIds: string[],
): Promise<Contractor> {
    return apiPut<Contractor>(`/contractors/${contractorId}/sites`, { siteIds }, authStore)
}

export async function uploadContractorCertificate(
    authStore: AuthStore,
    contractorId: string,
    kind: 'wsib' | 'insurance' | 'cor',
    file: File,
): Promise<Contractor> {
    const form = new FormData()
    form.append('file', file)
    return apiPostFormData<Contractor>(
        `/contractors/${contractorId}/certificates/${kind}/file`,
        form,
        authStore,
    )
}