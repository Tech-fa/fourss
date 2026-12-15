import type { PublicClause } from '@/components/standards/endpoints'

export type ClauseTreeNode = PublicClause & { children: ClauseTreeNode[] }

export function buildClauseTree(flat: PublicClause[]): ClauseTreeNode[] {
    const byId = new Map<string, ClauseTreeNode>()
    for (const clause of flat) {
        byId.set(clause.id, { ...clause, children: [] })
    }
    const roots: ClauseTreeNode[] = []
    for (const node of byId.values()) {
        if (node.parentId && byId.has(node.parentId)) {
            byId.get(node.parentId)!.children.push(node)
        } else {
            roots.push(node)
        }
    }
    const sortNodes = (nodes: ClauseTreeNode[]) => {
        nodes.sort((left, right) => left.sortOrder - right.sortOrder || left.number.localeCompare(right.number))
        nodes.forEach((child) => sortNodes(child.children))
    }
    sortNodes(roots)
    return roots
}

/** Visible clause ids when searching by number or title (includes ancestor chain). */
export function filterClauseTree(flat: PublicClause[], query: string): Set<string> {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) {
        return new Set(flat.map((clause) => clause.id))
    }
    const byId = new Map(flat.map((clause) => [clause.id, clause]))
    const visible = new Set<string>()
    for (const clause of flat) {
        const matches =
            clause.number.toLowerCase().includes(trimmed) ||
            clause.title.toLowerCase().includes(trimmed)
        if (!matches) continue
        let current: PublicClause | undefined = clause
        while (current) {
            visible.add(current.id)
            current = current.parentId ? byId.get(current.parentId) : undefined
        }
    }
    return visible
}

export function collectVisibleNumbers(flat: PublicClause[], query: string): string[] {
    const visible = filterClauseTree(flat, query)
    return flat.filter((clause) => visible.has(clause.id)).map((clause) => clause.number)
}

export function applicabilitySaveEnabled(applicable: boolean, justification: string): boolean {
    if (applicable) return true
    return justification.trim().length >= 10
}