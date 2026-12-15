export type RevisionKindUi = 'major' | 'minor'

const MIN_REASON = 3
const MAX_REASON = 2000
const MIN_SUMMARY = 3
const MAX_SUMMARY = 4000

export function validateVersionChangeFields(options: {
    nextVersionNumber: number
    reasonForChange: string
    changes: string
    reasonPrefilled?: boolean
    requireSummaryOnly?: boolean
}): string | null {
    const reason = options.reasonForChange.trim()
    const summary = options.changes.trim()
    const needsBoth = options.nextVersionNumber >= 2

    if (!needsBoth) {
        if (reason && reason.length < MIN_REASON) {
            return 'document.version_change.validation_reason_min'
        }
        if (reason.length > MAX_REASON) {
            return 'document.version_change.validation_reason_max'
        }
        if (summary && summary.length < MIN_SUMMARY) {
            return 'document.version_change.validation_summary_min'
        }
        if (summary.length > MAX_SUMMARY) {
            return 'document.version_change.validation_summary_max'
        }
        return null
    }

    if (options.requireSummaryOnly) {
        if (summary.length < MIN_SUMMARY) {
            return 'document.version_change.validation_summary_required'
        }
        if (summary.length > MAX_SUMMARY) {
            return 'document.version_change.validation_summary_max'
        }
        return null
    }

    if (!options.reasonPrefilled && reason.length < MIN_REASON) {
        return 'document.version_change.validation_reason_required'
    }
    if (reason.length > MAX_REASON) {
        return 'document.version_change.validation_reason_max'
    }
    if (summary.length < MIN_SUMMARY) {
        return 'document.version_change.validation_summary_required'
    }
    if (summary.length > MAX_SUMMARY) {
        return 'document.version_change.validation_summary_max'
    }
    return null
}

export function appendVersionChangeFormData(
    formData: FormData,
    fields: { reasonForChange: string; changes: string; revisionKind: RevisionKindUi },
    options: { includeReason?: boolean; includeSummary?: boolean } = {}
) {
    const includeReason = options.includeReason !== false
    const includeSummary = options.includeSummary !== false
    if (includeReason && fields.reasonForChange.trim()) {
        formData.append('reasonForChange', fields.reasonForChange.trim())
    }
    if (includeSummary && fields.changes.trim()) {
        formData.append('changes', fields.changes.trim())
    }
    formData.append('revisionKind', fields.revisionKind)
}