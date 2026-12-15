import { CrosswalkRelation } from './entities/clause-crosswalk.entity';

export type TransitionClassification =
  | 'unchanged'
  | 'renumbered'
  | 'changed'
  | 'removed'
  | 'added';

export type CrosswalkMapping = {
  targetClauseId: string;
  targetNumber: string;
  relation: CrosswalkRelation;
};

export type ClassifiedOldClause = {
  clauseId: string;
  number: string;
  title: string;
  classification: TransitionClassification;
  suggestedClauseId: string | null;
  newNumber: string | null;
  referenceCounts: Record<string, number>;
};

export type TransitionReportRow =
  | (ClassifiedOldClause & { side: 'old' })
  | {
      side: 'new';
      clauseId: string;
      number: string;
      title: string;
      classification: 'added';
      suggestedClauseId: null;
      newNumber: null;
      referenceCounts: Record<string, number>;
    };

export function classifyOldClause(
  mappings: CrosswalkMapping[],
  oldNumber: string,
): {
  classification: TransitionClassification;
  suggestedClauseId: string | null;
  newNumber: string | null;
} {
  if (mappings.length === 0) {
    return {
      classification: 'removed',
      suggestedClauseId: null,
      newNumber: null,
    };
  }
  const hasNonEquivalent = mappings.some(
    (m) =>
      m.relation === CrosswalkRelation.PARTIAL ||
      m.relation === CrosswalkRelation.RELATED,
  );
  const equivalents = mappings.filter(
    (m) => m.relation === CrosswalkRelation.EQUIVALENT,
  );
  if (hasNonEquivalent && equivalents.length === 0) {
    return {
      classification: 'changed',
      suggestedClauseId: mappings[0]?.targetClauseId ?? null,
      newNumber: mappings[0]?.targetNumber ?? null,
    };
  }
  if (hasNonEquivalent || equivalents.length > 1) {
    return {
      classification: 'changed',
      suggestedClauseId: equivalents[0]?.targetClauseId ?? mappings[0]?.targetClauseId ?? null,
      newNumber: equivalents[0]?.targetNumber ?? mappings[0]?.targetNumber ?? null,
    };
  }
  const only = equivalents[0];
  if (only.targetNumber === oldNumber) {
    return {
      classification: 'unchanged',
      suggestedClauseId: only.targetClauseId,
      newNumber: only.targetNumber,
    };
  }
  return {
    classification: 'renumbered',
    suggestedClauseId: only.targetClauseId,
    newNumber: only.targetNumber,
  };
}

export function buildTransitionReport(params: {
  oldClauses: { id: string; number: string; title: string }[];
  newClauses: { id: string; number: string; title: string }[];
  mappingsByOldId: Map<string, CrosswalkMapping[]>;
  referenceCountsByClauseId: Map<string, Record<string, number>>;
  registeredTypes: string[];
}): TransitionReportRow[] {
  const targetedNewIds = new Set<string>();
  for (const mappings of params.mappingsByOldId.values()) {
    for (const m of mappings) {
      targetedNewIds.add(m.targetClauseId);
    }
  }

  const emptyCounts = (): Record<string, number> => {
    const counts: Record<string, number> = {};
    for (const t of params.registeredTypes) {
      counts[t] = 0;
    }
    return counts;
  };

  const rows: TransitionReportRow[] = [];
  for (const old of params.oldClauses) {
    const mappings = params.mappingsByOldId.get(old.id) ?? [];
    const { classification, suggestedClauseId, newNumber } = classifyOldClause(
      mappings,
      old.number,
    );
    rows.push({
      side: 'old',
      clauseId: old.id,
      number: old.number,
      title: old.title,
      classification,
      suggestedClauseId,
      newNumber,
      referenceCounts:
        params.referenceCountsByClauseId.get(old.id) ?? emptyCounts(),
    });
  }
  for (const clause of params.newClauses) {
    if (targetedNewIds.has(clause.id)) {
      continue;
    }
    rows.push({
      side: 'new',
      clauseId: clause.id,
      number: clause.number,
      title: clause.title,
      classification: 'added',
      suggestedClauseId: null,
      newNumber: null,
      referenceCounts:
        params.referenceCountsByClauseId.get(clause.id) ?? emptyCounts(),
    });
  }
  return rows;
}

export function totalReferences(counts: Record<string, number>): number {
  return Object.values(counts).reduce((sum, n) => sum + n, 0);
}