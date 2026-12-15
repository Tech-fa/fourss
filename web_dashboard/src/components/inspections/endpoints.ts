import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const INSPECTION_ERROR_I18N_PREFIX = 'errors.inspection'

type AuthStore = ReturnType<typeof useAuthStore>

export function inspectionApiErrorBody(error: unknown): unknown {
    const e = error as { response?: { data?: unknown } }
    return e.response?.data ?? error
}

export type InspectionTemplateKind =
    | 'general'
    | 'jhsc_monthly'
    | 'equipment'
    | 'ppe'
    | 'emergency_equipment'
    | 'other'

export type InspectionVersionStatus = 'draft' | 'published' | 'retired'

export type InspectionItemAnswerType =
    | 'ok_deficient_na'
    | 'number'
    | 'text'
    | 'photo'
    | 'signature'

export type InspectionTemplateListItem = {
    id: string
    name: string
    description: string | null
    kind: InspectionTemplateKind
    isStarter: boolean
    seedKey: string | null
    publishedStatus: InspectionVersionStatus | null
    publishedVersionNumber: number | null
    draftVersionNumber: number | null
    updatedAt: number
}

export type InspectionItem = {
    id: string
    prompt: string
    guidance: string | null
    answerType: InspectionItemAnswerType
    required: boolean
    unit: string | null
    minValue: number | null
    maxValue: number | null
    hazardTypeId: string | null
    legalReference: string | null
    sortOrder: number
    sourceItemId: string | null
}

export type InspectionSection = {
    id: string
    title: string
    description: string | null
    sortOrder: number
    items: InspectionItem[]
}

export type InspectionVersionSummary = {
    id: string
    versionNumber: number
    status: InspectionVersionStatus
    changeNote: string | null
    publishedAt: number | null
    publishedById: string | null
    createdAt: number
    updatedAt: number
}

export type InspectionVersionDetail = InspectionVersionSummary & {
    sections: InspectionSection[]
}

export type TemplateSiteLink = {
    siteId: string
    siteAreaId?: string | null
}

export type InspectionTemplateDetail = {
    id: string
    name: string
    description: string | null
    kind: InspectionTemplateKind
    isStarter: boolean
    seedKey: string | null
    createdById: string
    createdAt: number
    updatedAt: number
    versions: InspectionVersionSummary[]
    draft: InspectionVersionDetail | null
    published: InspectionVersionDetail | null
    sites: TemplateSiteLink[]
    equipmentTypeIds: string[]
    clauseIds: string[]
}

export type DraftItemPayload = {
    id?: string
    prompt: string
    guidance?: string | null
    answerType: InspectionItemAnswerType
    required?: boolean
    unit?: string | null
    minValue?: number | null
    maxValue?: number | null
    hazardTypeId?: string | null
    legalReference?: string | null
    sortOrder: number
}

export type DraftSectionPayload = {
    id?: string
    title: string
    description?: string | null
    sortOrder: number
    items: DraftItemPayload[]
}

export type EquipmentType = {
    id: string
    name: string
    description: string | null
    seedKey: string | null
    createdAt: number
    updatedAt: number
}

export type ListTemplatesQuery = {
    search?: string
    kind?: InspectionTemplateKind
    site?: string
    equipmentType?: string
    status?: InspectionVersionStatus
}

export async function listInspectionTemplates(auth: AuthStore, query: ListTemplatesQuery = {}) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
        if (value) params.set(key, String(value))
    }
    const qs = params.toString()
    return apiGet<InspectionTemplateListItem[]>(
        `/inspections/templates${qs ? `?${qs}` : ''}`,
        auth,
    )
}

export async function getInspectionTemplate(auth: AuthStore, id: string) {
    return apiGet<InspectionTemplateDetail>(`/inspections/templates/${id}`, auth)
}

export async function getInspectionTemplateVersion(
    auth: AuthStore,
    id: string,
    versionNumber: number,
) {
    return apiGet<InspectionVersionDetail>(
        `/inspections/templates/${id}/versions/${versionNumber}`,
        auth,
    )
}

export async function createInspectionTemplate(
    auth: AuthStore,
    body: { name: string; description?: string; kind: InspectionTemplateKind },
) {
    return apiPost<InspectionTemplateDetail>('/inspections/templates', body, auth)
}

export async function copyInspectionTemplate(auth: AuthStore, id: string) {
    return apiPost<InspectionTemplateDetail>(`/inspections/templates/${id}/copy`, {}, auth)
}

export async function updateInspectionTemplateHeader(
    auth: AuthStore,
    id: string,
    body: { name?: string; description?: string | null; kind?: InspectionTemplateKind },
) {
    return apiPut<InspectionTemplateDetail>(`/inspections/templates/${id}`, body, auth)
}

export async function deleteInspectionTemplate(auth: AuthStore, id: string) {
    return apiDelete(`/inspections/templates/${id}`, auth)
}

export async function startInspectionDraft(auth: AuthStore, id: string) {
    return apiPost<InspectionVersionDetail>(`/inspections/templates/${id}/draft`, {}, auth)
}

export async function updateInspectionDraft(
    auth: AuthStore,
    id: string,
    sections: DraftSectionPayload[],
) {
    return apiPut<InspectionVersionDetail>(`/inspections/templates/${id}/draft`, { sections }, auth)
}

export async function publishInspectionDraft(
    auth: AuthStore,
    id: string,
    changeNote?: string | null,
) {
    return apiPost<InspectionTemplateDetail>(
        `/inspections/templates/${id}/draft/publish`,
        { changeNote: changeNote ?? null },
        auth,
    )
}

export async function retireInspectionTemplate(auth: AuthStore, id: string) {
    return apiPost<InspectionTemplateDetail>(`/inspections/templates/${id}/retire`, {}, auth)
}

export async function updateInspectionTemplateLinks(
    auth: AuthStore,
    id: string,
    body: {
        sites?: TemplateSiteLink[]
        equipmentTypeIds?: string[]
        clauseIds?: string[]
    },
) {
    return apiPut<InspectionTemplateDetail>(`/inspections/templates/${id}/links`, body, auth)
}

export async function listEquipmentTypes(auth: AuthStore) {
    return apiGet<EquipmentType[]>('/inspections/equipment-types', auth)
}

export async function createEquipmentType(
    auth: AuthStore,
    body: { name: string; description?: string | null },
) {
    return apiPost<EquipmentType>('/inspections/equipment-types', body, auth)
}

export async function updateEquipmentType(
    auth: AuthStore,
    id: string,
    body: { name?: string; description?: string | null },
) {
    return apiPut<EquipmentType>(`/inspections/equipment-types/${id}`, body, auth)
}

export async function deleteEquipmentType(auth: AuthStore, id: string) {
    return apiDelete(`/inspections/equipment-types/${id}`, auth)
}