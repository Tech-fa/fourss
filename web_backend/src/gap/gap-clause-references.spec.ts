import { In } from 'typeorm';
import { GapAssessmentStatus } from './entities/gap-assessment.entity';
import { GapClauseReferenceProviders } from './gap-clause-references';

describe('Gap clause reference providers (AC-10)', () => {
  const clauseA = 'clause-a';
  const clauseB = 'clause-b';

  const questionRepository = {
    createQueryBuilder: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
  };
  const templateRepository = { find: jest.fn() };
  const itemRepository = {
    createQueryBuilder: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
  };
  const assessmentRepository = { find: jest.fn() };

  let providers: GapClauseReferenceProviders;

  beforeEach(() => {
    jest.clearAllMocks();
    providers = new GapClauseReferenceProviders(
      { register: jest.fn() } as never,
      questionRepository as never,
      templateRepository as never,
      itemRepository as never,
      assessmentRepository as never,
    );
  });

  it('countByClause returns 2 questions and 3 in-progress items for clause A', async () => {
    const qqb = {
      innerJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn(async () => [{ clauseId: clauseA, cnt: '2' }]),
    };
    questionRepository.createQueryBuilder.mockReturnValue(qqb);

    const iqb = {
      innerJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn(async () => [{ clauseId: clauseA, cnt: '3' }]),
    };
    itemRepository.createQueryBuilder.mockReturnValue(iqb);

    const questionProvider = providers.gapQuestionProvider();
    const itemProvider = providers.gapItemProvider();
    const qCounts = await questionProvider.countByClause([clauseA]);
    const iCounts = await itemProvider.countByClause([clauseA]);
    expect(qCounts.get(clauseA)).toBe(2);
    expect(iCounts.get(clauseA)).toBe(3);
  });

  it('remap moves only custom-template questions and in-progress items (AC-10)', async () => {
    templateRepository.find.mockResolvedValue([{ id: 'custom-tpl' }]);
    questionRepository.find.mockResolvedValue([
      { id: 'q1', clauseId: clauseA, templateId: 'custom-tpl', deleted: false },
      { id: 'q2', clauseId: clauseA, templateId: 'custom-tpl', deleted: false },
    ]);
    assessmentRepository.find.mockResolvedValue([{ id: 'assess-open' }]);
    itemRepository.find.mockResolvedValue([
      { id: 'i1', clauseId: clauseA, assessmentId: 'assess-open' },
      { id: 'i2', clauseId: clauseA, assessmentId: 'assess-open' },
      { id: 'i3', clauseId: clauseA, assessmentId: 'assess-open' },
    ]);

    const questionProvider = providers.gapQuestionProvider();
    const itemProvider = providers.gapItemProvider();
    const qMoved = await questionProvider.remap(clauseA, clauseB);
    const iMoved = await itemProvider.remap(clauseA, clauseB);

    expect(qMoved).toBe(2);
    expect(iMoved).toBe(3);
    expect(questionRepository.save).toHaveBeenCalledTimes(2);
    expect(itemRepository.save).toHaveBeenCalledTimes(3);
    expect(questionRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          clauseId: clauseA,
          templateId: In(['custom-tpl']),
        }),
      }),
    );
    expect(assessmentRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: In([GapAssessmentStatus.DRAFT, GapAssessmentStatus.IN_PROGRESS]),
        }),
      }),
    );
  });
});