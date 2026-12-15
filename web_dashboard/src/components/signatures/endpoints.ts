import { apiGet, apiPost } from '@/util/api'
import type { useAuthStore } from '@/stores/auth'

export const SIGNATURES_ERROR_I18N_PREFIX = 'errors.signatures'

export type SignatureMethod = 'click' | 'typed' | 'drawn'

export type SignatureMeaning =
    | 'approved'
    | 'reviewed'
    | 'acknowledged'
    | 'attended'
    | 'completed'
    | 'verified'
    | 'witnessed'
    | 'reported'

export type SignatureRecord = {
    id: string
    recordType: string
    recordId: string
    recordVersion: string
    signerId: string
    signerName: string
    signedAt: number
    meaning: SignatureMeaning
    method: SignatureMethod
    typedName?: string | null
    imageData?: string | null
    contentHash?: string | null
}

export type SignaturePadSubmit =
    | { method: 'drawn'; imageData: string }
    | { method: 'typed'; typedName: string }

type AuthStore = ReturnType<typeof useAuthStore>

export function listSignatures(
    recordType: string,
    recordId: string,
    authStore: AuthStore,
) {
    return apiGet<SignatureRecord[]>('/signatures', authStore, {
        recordType,
        recordId,
    })
}

export function createSignature(
    body: {
        recordType: string
        recordId: string
        meaning: SignatureMeaning
        method: 'typed' | 'drawn'
        typedName?: string
        imageData?: string
    },
    authStore: AuthStore,
) {
    return apiPost<SignatureRecord>('/signatures', body, authStore)
}