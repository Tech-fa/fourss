export type ImpartialityConflict =
  | { kind: 'own_team'; teamId: number }
  | { kind: 'own_work'; userId: string };

/** Auditee scope and team membership for one auditor user. */
export type ImpartialityInstance = {
  auditeeTeamIds: number[];
  auditeeUserIds: string[];
  personnelTeamIds: number[];
};

export function conflictsFor(
  personnelUserId: string | null | undefined,
  instance: ImpartialityInstance,
): ImpartialityConflict[] {
  if (!personnelUserId) {
    return [];
  }
  const conflicts: ImpartialityConflict[] = [];
  const auditeeTeams = new Set(instance.auditeeTeamIds ?? []);
  for (const teamId of instance.personnelTeamIds ?? []) {
    if (auditeeTeams.has(teamId)) {
      conflicts.push({ kind: 'own_team', teamId });
    }
  }
  const auditeeUsers = new Set(instance.auditeeUserIds ?? []);
  if (auditeeUsers.has(personnelUserId)) {
    conflicts.push({ kind: 'own_work', userId: personnelUserId });
  }
  return conflicts;
}

export function impartialityConflictKey(conflict: ImpartialityConflict): string {
  if (conflict.kind === 'own_team') {
    return `own_team:${conflict.teamId}`;
  }
  return `own_work:${conflict.userId}`;
}

export function conflictsEqual(
  a: ImpartialityConflict[],
  b: ImpartialityConflict[],
): boolean {
  const keys = (list: ImpartialityConflict[]) =>
    [...list].map(impartialityConflictKey).sort().join('|');
  return keys(a) === keys(b);
}

export const IMPARTIALITY_REASON_MIN = 3;
export const IMPARTIALITY_REASON_MAX = 2000;

export function isValidImpartialityReason(reason: string | undefined): boolean {
  if (reason == null) return false;
  const trimmed = reason.trim();
  return (
    trimmed.length >= IMPARTIALITY_REASON_MIN &&
    trimmed.length <= IMPARTIALITY_REASON_MAX
  );
}