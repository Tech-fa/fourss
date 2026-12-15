import type { CoverageCellStatus } from './endpoints'

export function coverageCellPresentation(
    status: CoverageCellStatus,
    translate: (key: string) => string
) {
    switch (status) {
        case 'audited':
            return {
                icon: 'fa-circle-check',
                label: translate('audit.coverage.status_audited'),
                className: 'bg-green-100 text-green-900 border-green-200'
            }
        case 'planned':
            return {
                icon: 'fa-calendar-days',
                label: translate('audit.coverage.status_planned'),
                className: 'bg-blue-100 text-blue-900 border-blue-200'
            }
        default:
            return {
                icon: 'fa-circle-minus',
                label: translate('audit.coverage.status_not_covered'),
                className: 'bg-neutral-100 text-neutral-800 border-neutral-200'
            }
    }
}