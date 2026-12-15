import { DocumentReviewInboxSource } from '../inbox/sources/document-review.source';
import { fromLocalDate } from '../util/deadline';

describe('DocumentReviewInboxSource periodic review items', () => {
  it('returns inbox items for owned documents due within 30 days', async () => {
    const toronto = 'America/Toronto';
    const now = fromLocalDate('2027-01-01', toronto);
    const dueSoon = fromLocalDate('2027-01-15', toronto);

    const versionQb = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => []),
    };
    const documentQb = {
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => [
        {
          id: 'doc-1',
          title: 'Policy',
          documentCode: 'POL-1',
          nextReviewDate: dueSoon,
          updatedAt: now,
          siteId: null,
        },
        {
          id: 'doc-2',
          title: 'Far',
          documentCode: 'POL-2',
          nextReviewDate: fromLocalDate('2027-06-01', toronto),
          updatedAt: now,
          siteId: null,
        },
      ]),
    };

    const source = new DocumentReviewInboxSource(
      { createQueryBuilder: () => versionQb } as never,
      { createQueryBuilder: () => documentQb } as never,
      { timeZoneOf: jest.fn(async () => toronto) } as never,
    );

    const items = await source.itemsFor('owner-1', { now, daysSoon: 30 });
    const periodic = items.filter((i) => i.context === 'POL-1' || i.context === 'POL-2');
    expect(periodic).toHaveLength(1);
    expect(periodic[0].id).toBe('doc-1');
    expect(periodic[0].route).toBe('/plan/documents/doc-1');
  });
});