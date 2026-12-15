export const NC_SOURCE_VALUES = [
    'internal_audit',
    'certification_body_audit',
    'cor_audit',
    'inspection',
    'incident',
    'worker_report',
    'legal_evaluation',
    'management_review',
    'complaint',
    'regulator_order',
    'other',
] as const

export type NcSourceValue = (typeof NC_SOURCE_VALUES)[number]

export function ncSourceLabel(
    source: string | null | undefined,
    t: (key: string) => string,
    te?: (key: string) => boolean
): string {
    if (!source) return ''
    const key = `nc.source.options.${source}`
    if (te && !te(key)) return source
    const translated = t(key)
    return translated === key ? source : translated
}