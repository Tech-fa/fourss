import { CrosswalkRelation } from './entities/clause-crosswalk.entity';
import { buildTransitionReport, classifyOldClause } from './transition';

describe('transition classification (AC-4)', () => {
  const equivalents = (
    targetClauseId: string,
    targetNumber: string,
  ): Parameters<typeof classifyOldClause>[0] => [
    {
      targetClauseId,
      targetNumber,
      relation: CrosswalkRelation.EQUIVALENT,
    },
  ];

  it('classifies unchanged, renumbered, changed, and removed', () => {
    expect(classifyOldClause(equivalents('c63', '6.3'), '6.3')).toEqual({
      classification: 'unchanged',
      suggestedClauseId: 'c63',
      newNumber: '6.3',
    });
    expect(classifyOldClause(equivalents('c64', '6.4'), '8.1.3')).toEqual({
      classification: 'renumbered',
      suggestedClauseId: 'c64',
      newNumber: '6.4',
    });
    expect(
      classifyOldClause(
        [
          {
            targetClauseId: 'c101',
            targetNumber: '10.1',
            relation: CrosswalkRelation.PARTIAL,
          },
        ],
        '10.1',
      ),
    ).toEqual({
      classification: 'changed',
      suggestedClauseId: 'c101',
      newNumber: '10.1',
    });
    expect(classifyOldClause([], '10.3')).toEqual({
      classification: 'removed',
      suggestedClauseId: null,
      newNumber: null,
    });
  });

  it('builds report rows with added clause and reference counts', () => {
    const rows = buildTransitionReport({
      oldClauses: [
        { id: 'o63', number: '6.3', title: 'A' },
        { id: 'o813', number: '8.1.3', title: 'B' },
        { id: 'o101', number: '10.1', title: 'C' },
        { id: 'o103', number: '10.3', title: 'D' },
      ],
      newClauses: [
        { id: 'n63', number: '6.3', title: 'A' },
        { id: 'n814', number: '8.1.4', title: 'E' },
        { id: 'n101', number: '10.1', title: 'C' },
        { id: 'n64', number: '6.4', title: 'F' },
      ],
      mappingsByOldId: new Map([
        [
          'o63',
          [
            {
              targetClauseId: 'n63',
              targetNumber: '6.3',
              relation: CrosswalkRelation.EQUIVALENT,
            },
          ],
        ],
        [
          'o813',
          [
            {
              targetClauseId: 'n64',
              targetNumber: '6.4',
              relation: CrosswalkRelation.EQUIVALENT,
            },
          ],
        ],
        [
          'o101',
          [
            {
              targetClauseId: 'n101',
              targetNumber: '10.1',
              relation: CrosswalkRelation.PARTIAL,
            },
          ],
        ],
      ]),
      referenceCountsByClauseId: new Map([
        ['o813', { checklist_question: 1, evidence_link: 2 }],
        ['o103', { checklist_question: 0, evidence_link: 0 }],
      ]),
      registeredTypes: ['checklist_question', 'evidence_link'],
    });
    const byNumber = (n: string) =>
      rows.find((r) => r.number === n) as (typeof rows)[0];
    expect(byNumber('6.3').classification).toBe('unchanged');
    expect(byNumber('8.1.3').classification).toBe('renumbered');
    expect(byNumber('10.1').classification).toBe('changed');
    expect(byNumber('10.3').classification).toBe('removed');
    expect(rows.find((r) => r.number === '8.1.4')?.classification).toBe('added');
    expect(byNumber('8.1.3').referenceCounts).toEqual({
      checklist_question: 1,
      evidence_link: 2,
    });
  });
});