export interface ReminderChoice {
    key: string
    labelKey: string
}

export interface ReminderSource {
    key: string
    labelKey: string
    anchors: ReminderChoice[]
    recipients: ReminderChoice[]
    statuses: ReminderChoice[]
    defaultRecipientKeys: string[]
    defaultStatusKeys: string[]
}

export interface ReminderRule {
    id: string
    sourceKey: string
    anchorKey: string
    offsetDays: number
    direction: 'before' | 'after'
    recipientKeys: string[]
    statusKeys: string[]
    enabled: boolean
}

export type ReminderRuleInput = Omit<ReminderRule, 'id'>

export interface ReminderEscalation {
    id: string
    sourceKey: string
    anchorKey: string
    level: number
    overdueDays: number
    recipientKeys: string[]
    statusKeys: string[]
    enabled: boolean
}

export type ReminderEscalationInput = Omit<ReminderEscalation, 'id'>

export interface ReminderSendRow {
    id: string
    sourceKey: string
    entityId: string
    titleSnapshot: string
    recipientUserId: string | null
    recipientEmail: string
    channel: 'email' | 'in_app' | 'digest'
    kind: 'reminder' | 'escalation'
    escalationLevel: number | null
    anchorDay: string
    sentAt: number
}
