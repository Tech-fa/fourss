import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

type AuthStore = ReturnType<typeof useAuthStore>

export const CONSULTATION_ERROR_I18N_PREFIX = 'errors.consultation'

export type ConsultationParticipantPayload = {
    userId?: string | null
    name?: string | null
    nonManagerial: boolean
    workerRepresentative?: boolean
    roleNote?: string | null
}

export type ConsultationRecordPayload = {
    recordType: string
    recordId: string
    topic: string
    isoItem: string
    method: string
    heldAt: number
    siteId?: string | null
    inputReceived?: string | null
    response?: string | null
    participants: ConsultationParticipantPayload[]
}

export type ConsultationRecord = ConsultationRecordPayload & {
    id: string
    teamId: number
    createdById: string
    createdAt: number
    updatedAt: number
    participants: Array<ConsultationParticipantPayload & { id: string }>
}

export function listConsultationRecords(
    authStore: AuthStore,
    recordType: string,
    recordId: string
) {
    return apiGet<ConsultationRecord[]>(
        `/consultation?recordType=${encodeURIComponent(recordType)}&recordId=${encodeURIComponent(recordId)}`,
        authStore
    )
}

export function createConsultationRecord(authStore: AuthStore, body: ConsultationRecordPayload) {
    return apiPost<ConsultationRecord>('/consultation', body, authStore)
}

export function updateConsultationRecord(
    authStore: AuthStore,
    id: string,
    body: ConsultationRecordPayload
) {
    return apiPut<ConsultationRecord>(`/consultation/${id}`, body, authStore)
}

export function deleteConsultationRecord(authStore: AuthStore, id: string) {
    return apiDelete(`/consultation/${id}`, authStore)
}

export type ParticipationReportRow = {
    recordType: string
    labelKey: string
    totalInPeriod: number
    withWorkerParticipation: number
    participationPercent?: number | null
    withoutParticipation: Array<{
        id: string
        title: string | null
        link: string
        createdAt: number
    }>
}

export type ParticipationReport = {
    from: number
    to: number
    siteId?: string | null
    rows: ParticipationReportRow[]
}

export function fetchParticipationReport(
    authStore: AuthStore,
    from: number,
    to: number,
    siteId?: string | null
) {
    const params = new URLSearchParams({
        from: String(from),
        to: String(to)
    })
    if (siteId) {
        params.set('siteId', siteId)
    }
    return apiGet<ParticipationReport>(`/consultation/participation-report?${params}`, authStore)
}