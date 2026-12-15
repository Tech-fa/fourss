import type { DocumentReviewStatus } from '@/util/interfaces'

export function documentReviewStatusChipClass(status: DocumentReviewStatus | string | undefined): string {
    switch (status) {
        case 'overdue':
            return 'border-red-200 bg-red-50 text-red-900'
        case 'due_soon':
            return 'border-amber-200 bg-amber-50 text-amber-900'
        case 'in_revision':
            return 'border-blue-200 bg-blue-50 text-blue-900'
        case 'current':
            return 'border-emerald-200 bg-emerald-50 text-emerald-900'
        case 'not_scheduled':
        default:
            return 'border-neutral-200 bg-neutral-50 text-neutral-800'
    }
}

export const OHSA_POLICY_KINDS = [
    'ohs_policy',
    'workplace_violence_policy',
    'workplace_harassment_policy',
] as const