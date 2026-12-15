import { apiDelete, apiGet, apiPost, apiPut } from '@/util/api'
import type { AuditFindingGrade } from '@/util/interfaces'

interface AuthStore {
    logout: Function
    setLoginState: Function
    renewToken: Function
    state: { token: string | null; expiryDate: number }
    hasPermissions: Function
}

export function listFindingGrades(auth: AuthStore) {
    return apiGet<AuditFindingGrade[]>('/audits/finding-grades', auth)
}

export function createFindingGrade(
    body: { name: string; category: string; colour: string; sortOrder?: number },
    auth: AuthStore
) {
    return apiPost<AuditFindingGrade>('/audits/finding-grades', body, auth)
}

export function updateFindingGrade(
    id: string,
    body: { name?: string; colour?: string; sortOrder?: number },
    auth: AuthStore
) {
    return apiPut<AuditFindingGrade>(`/audits/finding-grades/${id}`, body, auth)
}

export function deleteFindingGrade(id: string, auth: AuthStore) {
    return apiDelete(`/audits/finding-grades/${id}`, auth)
}