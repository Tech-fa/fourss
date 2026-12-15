import type { InspectionItemAnswerType } from './endpoints'

export type DraftItemInput = {
    answerType: InspectionItemAnswerType
    minValue?: number | string | null
    maxValue?: number | string | null
    sortOrder: number
}

export type DraftSectionInput = {
    sortOrder: number
    items: DraftItemInput[]
}

function asNumber(value: number | string | null | undefined): number | null {
    if (value === null || value === undefined || value === '') return null
    const n = typeof value === 'number' ? value : Number(value)
    return Number.isFinite(n) ? n : null
}

export function assertContiguousSortOrder(
    orders: number[],
    errorCode: 'INSPECTION_010' | 'INSPECTION_011',
): string | null {
    if (!orders.length) return null
    const sorted = [...orders].sort((a, b) => a - b)
    for (let i = 0; i < sorted.length; i++) {
        if (sorted[i] !== i) return errorCode
    }
    return null
}

export function validateDraftItem(item: DraftItemInput): string | null {
    const min = asNumber(item.minValue)
    const max = asNumber(item.maxValue)
    if (item.answerType === 'photo' || item.answerType === 'signature') {
        if (min !== null || max !== null) return 'INSPECTION_009'
        return null
    }
    if (item.answerType === 'number' && min !== null && max !== null && min > max) {
        return 'INSPECTION_008'
    }
    return null
}

export function validateDraftSections(sections: DraftSectionInput[]): string | null {
    const sectionOrder = assertContiguousSortOrder(
        sections.map((s) => s.sortOrder),
        'INSPECTION_010',
    )
    if (sectionOrder) return sectionOrder
    for (const section of sections) {
        const itemOrder = assertContiguousSortOrder(
            section.items.map((i) => i.sortOrder),
            'INSPECTION_011',
        )
        if (itemOrder) return itemOrder
        for (const item of section.items) {
            const itemErr = validateDraftItem(item)
            if (itemErr) return itemErr
        }
    }
    return null
}

export function countDraftItems(sections: DraftSectionInput[]): number {
    return sections.reduce((n, s) => n + s.items.length, 0)
}