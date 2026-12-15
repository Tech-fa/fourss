export const INBOX_ERROR_I18N_PREFIX = 'errors.inbox' as const

export type InboxKind =
    | 'action'
    | 'approval'
    | 'acknowledgement'
    | 'review'
    | 'training'
    | 'other'

export type InboxUrgency = 'overdue' | 'due_soon' | 'scheduled' | null

export type InboxItem = {
    type: string
    kind: InboxKind
    labelKey: string
    id: string
    title: string
    context: string | null
    route: string
    dueDate: number | null
    status: string | null
    createdAt: number | null
    urgency: InboxUrgency
}

export type InboxListResponse = {
    items: InboxItem[]
}

export type InboxSummaryResponse = {
    total: number
    overdue: number
    dueSoon: number
}