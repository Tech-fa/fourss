import fs from 'node:fs';
import path from 'node:path';
import { ClauseKind } from '../../standards/standards.enums';
import { parseStandardImportFile } from '../../standards/clause-tree.schema';
import { ISO_GAP_TEMPLATE_SEED } from './iso45001-gap-template';

const seedDir = path.join(__dirname, '../../standards/seed');
const iso = parseStandardImportFile(
  JSON.parse(fs.readFileSync(path.join(seedDir, 'iso-45001-2018.tree.json'), 'utf8')),
);

describe('ISO 45001 gap template seed coverage (AC-3)', () => {
  const parentNumbers = new Set(
    iso.clauses
      .map((c) => c.parent_number)
      .filter((p): p is string => Boolean(p)),
  );
  const leafClauses = iso.clauses.filter(
    (c) => c.kind === ClauseKind.CLAUSE && !parentNumbers.has(c.number),
  );

  const questionsByClauseNumber = new Map<string, typeof ISO_GAP_TEMPLATE_SEED>();
  for (const entry of ISO_GAP_TEMPLATE_SEED) {
    const number = entry.clauseRef.split(':')[1];
    const list = questionsByClauseNumber.get(number) ?? [];
    list.push(entry);
    questionsByClauseNumber.set(number, list);
    expect(entry.text.trim().length).toBeGreaterThan(0);
    const clause = iso.clauses.find((c) => c.number === number);
    expect(clause).toBeDefined();
  }

  it('covers every leaf clause with at least one question', () => {
    const uncovered = leafClauses.filter(
      (c) => !(questionsByClauseNumber.get(c.number)?.length ?? 0),
    );
    expect(uncovered.map((c) => c.number)).toEqual([]);
  });

  it('covers every documented information row', () => {
    const missing: string[] = [];
    for (const clause of iso.clauses) {
      for (const di of clause.documented_information ?? []) {
        const linked = (questionsByClauseNumber.get(clause.number) ?? []).some(
          (q) => q.documentedInformationKey === di.key,
        );
        if (!linked) {
          missing.push(`${clause.number}:${di.key}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});