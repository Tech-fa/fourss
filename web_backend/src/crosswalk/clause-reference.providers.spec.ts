import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClauseReferenceRegistry } from '../standards/clause-references';
import {
  ChecklistQuestionClauseReferenceProvider,
  EvidenceLinkClauseReferenceProvider,
} from './clause-reference.providers';
import { ChecklistQuestionClause } from '../audit/entities/checklist-question-clause.entity';
import { ChecklistQuestionDefinition } from '../audit/entities/checklist-question-definition.entity';
import { ClauseEvidenceLink } from '../evidence/entities/clause-evidence-link.entity';

describe('Clause reference providers', () => {
  it('registers checklist_question and evidence_link', async () => {
    const registry = new ClauseReferenceRegistry();
    const checklistRepo = { createQueryBuilder: jest.fn(), find: jest.fn(), findOne: jest.fn(), save: jest.fn(), delete: jest.fn() };
    const questionRepo = {};
    const evidenceRepo = { createQueryBuilder: jest.fn(), find: jest.fn(), create: jest.fn(), save: jest.fn() };
    const module = await Test.createTestingModule({
      providers: [
        { provide: ClauseReferenceRegistry, useValue: registry },
        ChecklistQuestionClauseReferenceProvider,
        EvidenceLinkClauseReferenceProvider,
        { provide: getRepositoryToken(ChecklistQuestionClause), useValue: checklistRepo },
        { provide: getRepositoryToken(ChecklistQuestionDefinition), useValue: questionRepo },
        { provide: getRepositoryToken(ClauseEvidenceLink), useValue: evidenceRepo },
      ],
    }).compile();
    const checklist = module.get(ChecklistQuestionClauseReferenceProvider);
    const evidence = module.get(EvidenceLinkClauseReferenceProvider);
    checklist.onModuleInit();
    evidence.onModuleInit();
    expect(registry.types()).toEqual(['checklist_question', 'evidence_link']);
  });

  it('counts and lists checklist question links', async () => {
    const registry = new ClauseReferenceRegistry();
    const checklistRepo = {
      createQueryBuilder: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([{ clauseId: 'c1', cnt: '2' }]),
      })),
      find: jest.fn(async () => [
        {
          questionDefinitionId: 'q1',
          clauseId: 'c1',
          questionDefinition: { questionText: 'What?' },
        },
      ]),
    };
    const module = await Test.createTestingModule({
      providers: [
        { provide: ClauseReferenceRegistry, useValue: registry },
        ChecklistQuestionClauseReferenceProvider,
        { provide: getRepositoryToken(ChecklistQuestionClause), useValue: checklistRepo },
        { provide: getRepositoryToken(ChecklistQuestionDefinition), useValue: {} },
      ],
    }).compile();
    module.get(ChecklistQuestionClauseReferenceProvider).onModuleInit();
    const provider = registry.get('checklist_question')!;
    const counts = await provider.countByClause(['c1']);
    expect(counts.get('c1')).toBe(2);
    const list = await provider.listByClause('c1');
    expect(list[0].id).toBe('q1');
  });

  it('remaps evidence links and copies pinned document versions (AC-5)', async () => {
    const registry = new ClauseReferenceRegistry();
    const saved: ClauseEvidenceLink[] = [];
    const evidenceRepo = {
      createQueryBuilder: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      })),
      find: jest.fn(async () => [
        {
          id: 'l1',
          clauseId: 'old',
          recordType: 'file',
          recordId: 'f1',
          recordVersionId: null,
          deleted: false,
        },
        {
          id: 'l2',
          clauseId: 'old',
          recordType: 'file',
          recordId: 'f2',
          recordVersionId: 'ver1',
          deleted: false,
        },
      ]),
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => {
        saved.push(v);
        return v;
      }),
    };
    const module = await Test.createTestingModule({
      providers: [
        { provide: ClauseReferenceRegistry, useValue: registry },
        EvidenceLinkClauseReferenceProvider,
        { provide: getRepositoryToken(ClauseEvidenceLink), useValue: evidenceRepo },
      ],
    }).compile();
    module.get(EvidenceLinkClauseReferenceProvider).onModuleInit();
    const provider = registry.get('evidence_link')!;
    const count = await provider.remap('old', 'new', 'user1');
    expect(count).toBe(2);
    expect(saved.some((l) => l.clauseId === 'new' && l.recordVersionId === 'ver1')).toBe(
      true,
    );
  });
});