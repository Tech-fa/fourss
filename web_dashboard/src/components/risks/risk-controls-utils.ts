import type { RiskControl } from '@/util/interfaces'

const HIERARCHY_ORDER = ['elimination', 'substitution', 'engineering', 'administrative', 'ppe']

export function sortControlsByHierarchy(rows: RiskControl[]): RiskControl[] {
    return [...rows].sort(
        (a, b) => HIERARCHY_ORDER.indexOf(a.hierarchyLevel) - HIERARCHY_ORDER.indexOf(b.hierarchyLevel)
    )
}