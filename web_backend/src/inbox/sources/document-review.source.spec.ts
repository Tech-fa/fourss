import { DocumentReviewInboxSource } from './document-review.source';
import { DocumentStatus } from '../../document/document.enums';

describe('DocumentReviewInboxSource (AC-2)', () => {
  it('lists documents awaiting review from the user', async () => {
    const qb = {
      innerJoinAndSelect: () => qb,
      innerJoin: () => qb,
      leftJoin: () => qb,
      where: () => qb,
      andWhere: () => qb,
      orderBy: () => qb,
      take: () => qb,
      getMany: async () => [
        {
          id: 3,
          status: DocumentStatus.IN_REVIEW,
          createdAt: 5,
          document: {
            id: 'doc-2',
            title: 'Procedure',
            approvalDueDate: 0,
            dueDate: 200,
          },
        },
      ],
    };
    const source = new DocumentReviewInboxSource({
      createQueryBuilder: () => qb,
    } as any);
    const items = await source.itemsFor('reviewer-1', { now: 0, daysSoon: 3 });
    expect(items[0]).toMatchObject({
      type: 'document_review',
      route: '/plan/documents/doc-2',
      dueDate: 200,
    });
  });
});