import { apiDelete, apiGet, apiPost, apiPostFormData } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export type ImportKind = {
    kind: string
    labelKey: string
    permission: { subject: string; actions: string[] }
    columns: { name: string; required: boolean; description: string }[]
}

export type ImportRowError = {
    column: string
    code: string
    params?: Record<string, string>
}

export type ImportRowResult = {
    row: number
    data: Record<string, string>
    errors: ImportRowError[]
}

export type ImportBatchSummary = {
    created: number
    updated: number
    unchanged: number
}

export type ImportBatch = {
    id: string
    kind: string
    status: 'preview' | 'committed' | 'discarded' | 'expired'
    fileName: string
    rowCount: number
    errorCount: number
    rows: ImportRowResult[]
    summary: ImportBatchSummary | null
    createdById: string
    createdAt: number
    committedAt: number | null
    expiresAt: number
}

export type ImportCommitResult = {
    id: string
    status: 'committed'
    summary: ImportBatchSummary
    committedAt: number
}

type AuthStore = ReturnType<typeof useAuthStore>

export async function fetchImportKinds(auth: AuthStore) {
    return apiGet<{ kinds: ImportKind[] }>('/imports/kinds', auth)
}

export async function downloadImportTemplate(kind: string, auth: AuthStore) {
    return apiGet<Blob>(`/imports/${encodeURIComponent(kind)}/template`, auth, {}, 'blob')
}

export async function previewImportFile(kind: string, file: File, auth: AuthStore) {
    const form = new FormData()
    form.append('file', file)
    return apiPostFormData<ImportBatch>(
        `/imports/${encodeURIComponent(kind)}/preview`,
        form,
        auth
    )
}

export async function fetchImportBatch(id: string, auth: AuthStore) {
    return apiGet<ImportBatch>(`/imports/batches/${encodeURIComponent(id)}`, auth)
}

export async function commitImportBatch(id: string, auth: AuthStore) {
    return apiPost<ImportCommitResult>(`/imports/batches/${encodeURIComponent(id)}/commit`, {}, auth)
}

export async function discardImportBatch(id: string, auth: AuthStore) {
    return apiDelete<void>(`/imports/batches/${encodeURIComponent(id)}`, auth)
}