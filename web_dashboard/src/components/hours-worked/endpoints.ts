import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'
import type { PaginatedResponse } from '@/util/interfaces'

export const HOURS_WORKED_ERROR_I18N_PREFIX = 'errors.hours_worked'

type AuthStore = ReturnType<typeof useAuthStore>

export type HoursWorkedEntry = {
    id: string
    siteId: string
    period: string
    employeeHours: number
    contractorHours: number
    totalHours: number
    source: 'manual' | 'csv'
    note?: string | null
}

export type HoursTotalsBucket = {
    employeeHours: number
    contractorHours: number
    totalHours: number
}

export type HoursWorkedSummary = {
    overall: HoursTotalsBucket
    bySite: Record<string, HoursTotalsBucket>
    byMonth: Record<string, HoursTotalsBucket>
    bySiteMonth: Record<string, Record<string, HoursTotalsBucket>>
}

export type CreateHoursWorkedPayload = {
    siteId: string
    period: string
    employeeHours: number | string
    contractorHours: number | string
    note?: string | null
}

export type UpdateHoursWorkedPayload = {
    employeeHours: number | string
    contractorHours: number | string
    note?: string | null
}

export async function getHoursWorkedSummary(
    authStore: AuthStore,
    query: { from: string; to: string; siteId?: string },
): Promise<HoursWorkedSummary> {
    const params = new URLSearchParams({ from: query.from, to: query.to })
    if (query.siteId) params.set('siteId', query.siteId)
    return apiGet<HoursWorkedSummary>(
        `/hours-worked/summary?${params.toString()}`,
        authStore,
    )
}

export async function listHoursWorked(
    authStore: AuthStore,
    query: { from: string; to: string; siteId?: string; page?: number; perPage?: number },
): Promise<PaginatedResponse<HoursWorkedEntry>> {
    const params = new URLSearchParams({ from: query.from, to: query.to })
    if (query.siteId) params.set('siteId', query.siteId)
    if (query.page) params.set('page', String(query.page))
    if (query.perPage) params.set('perPage', String(query.perPage))
    return apiGet<PaginatedResponse<HoursWorkedEntry>>(
        `/hours-worked?${params.toString()}`,
        authStore,
    )
}

export function createHoursWorked(authStore: AuthStore, payload: CreateHoursWorkedPayload) {
    return apiPost<HoursWorkedEntry>('/hours-worked', payload, authStore)
}

export function updateHoursWorked(
    authStore: AuthStore,
    id: string,
    payload: UpdateHoursWorkedPayload,
) {
    return apiPut<HoursWorkedEntry>(`/hours-worked/${id}`, payload, authStore)
}

export function deleteHoursWorked(authStore: AuthStore, id: string) {
    return apiDelete(`/hours-worked/${id}`, authStore)
}