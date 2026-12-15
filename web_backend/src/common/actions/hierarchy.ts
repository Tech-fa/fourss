export const HIERARCHY_LEVELS = [
  'elimination',
  'substitution',
  'engineering',
  'administrative',
  'ppe',
] as const;

export type HierarchyLevel = (typeof HIERARCHY_LEVELS)[number];

const STRONGER_LEVELS: HierarchyLevel[] = [
  'elimination',
  'substitution',
  'engineering',
];

export function isAdministrativeOrPpe(
  level: HierarchyLevel | null | undefined,
): boolean {
  return level === 'administrative' || level === 'ppe';
}

/**
 * D7: justification required when this action is admin/PPE-only control on a high-risk parent.
 */
export function requiresHierarchyJustification(params: {
  hierarchyLevel: HierarchyLevel | null | undefined;
  isHighRisk: boolean;
  otherLevelsOnParent: (HierarchyLevel | null | undefined)[];
}): boolean {
  const { hierarchyLevel, isHighRisk, otherLevelsOnParent } = params;
  if (!isHighRisk || !isAdministrativeOrPpe(hierarchyLevel)) {
    return false;
  }
  const hasStrongerSibling = otherLevelsOnParent.some((level) =>
    level ? STRONGER_LEVELS.includes(level) : false,
  );
  return !hasStrongerSibling;
}

export const MIN_HIERARCHY_JUSTIFICATION_LENGTH = 10;
export const MIN_VERIFICATION_NOTE_LENGTH = 10;

export function hierarchyJustificationValid(text: string | null | undefined): boolean {
  return (text?.trim().length ?? 0) >= MIN_HIERARCHY_JUSTIFICATION_LENGTH;
}

export function verificationNoteValid(text: string | null | undefined): boolean {
  return (text?.trim().length ?? 0) >= MIN_VERIFICATION_NOTE_LENGTH;
}