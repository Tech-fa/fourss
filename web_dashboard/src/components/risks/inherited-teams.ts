export type InheritedTeamSource = {
    team?: { id?: number; name?: string } | null
    teamId?: number
    process?: {
        organizationUnits?: Array<{
            id?: number
            name?: string
            organizationUnit?: { id?: number; name?: string | null } | null
        }>
    } | null
}

export function inheritedTeamNames(source: InheritedTeamSource | null | undefined): string {
    if (source?.team?.name) return source.team.name
    if (source?.process?.organizationUnits?.length) {
        return source.process.organizationUnits
            .map((unit) => unit.name || unit.organizationUnit?.name)
            .filter((name): name is string => Boolean(name && name.trim()))
            .join(', ')
    }
    return ''
}

export function firstInheritedTeamId(
    source: InheritedTeamSource | null | undefined
): number | null {
    if (source?.teamId != null) return Number(source.teamId)
    if (source?.team?.id != null) return Number(source.team.id)
    const id = (source?.process?.organizationUnits || [])
        .map((unit) => unit.organizationUnit?.id ?? unit.id)
        .find((value) => Number.isFinite(Number(value)))
    return id == null ? null : Number(id)
}