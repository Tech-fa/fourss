import type { OrganizationUnit } from './interfaces'

export type ImpartialityConflict =
  | { kind: 'own_team'; teamId: number }
  | { kind: 'own_work'; userId: string }

export function teamIdsForUser(
  userId: string | null | undefined,
  orgTeams: OrganizationUnit[],
): number[] {
  if (!userId) return []
  const ids: number[] = []
  for (const team of orgTeams) {
    if (team.members?.some((m) => m.user?.id === userId)) {
      ids.push(team.id)
    }
  }
  return ids
}

export function conflictsFor(
  personnelUserId: string | null | undefined,
  auditeeTeamIds: number[],
  auditeeUserIds: string[],
  personnelTeamIds: number[],
): ImpartialityConflict[] {
  if (!personnelUserId) return []
  const conflicts: ImpartialityConflict[] = []
  const auditeeTeams = new Set(auditeeTeamIds)
  for (const teamId of personnelTeamIds) {
    if (auditeeTeams.has(teamId)) {
      conflicts.push({ kind: 'own_team', teamId })
    }
  }
  if (auditeeUserIds.includes(personnelUserId)) {
    conflicts.push({ kind: 'own_work', userId: personnelUserId })
  }
  return conflicts
}