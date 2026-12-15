import type { HazardType } from './endpoints'

export type HazardTypeSelectOption = {
    id: string
    label: string
    isSystem?: boolean
    parentId?: string | null
}

export function flattenHazardTypesForSelect(
    nodes: HazardType[],
    parentLabel?: string
): HazardTypeSelectOption[] {
    const out: HazardTypeSelectOption[] = []
    for (const node of nodes) {
        const label = parentLabel ? `${parentLabel} › ${displayHazardTypeName(node)}` : displayHazardTypeName(node)
        out.push({
            id: node.id,
            label,
            isSystem: node.isSystem,
            parentId: node.parentId
        })
        if (node.children?.length) {
            out.push(...flattenHazardTypesForSelect(node.children, displayHazardTypeName(node)))
        }
    }
    return out
}

export function displayHazardTypeName(type: Pick<HazardType, 'name' | 'code' | 'isSystem'>, t?: (key: string) => string) {
    if (type.isSystem && type.code && t) {
        const key = `hazards.categories.${type.code}`
        const translated = t(key)
        if (translated !== key) return translated
    }
    return type.name
}