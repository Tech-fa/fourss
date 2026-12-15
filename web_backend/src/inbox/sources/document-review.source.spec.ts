import { DocumentReviewInboxSource } from './document-review.source';
import { DocumentStatus } from '../../document/document.enums';

describe('DocumentReviewInboxSource (AC-2)', () => {
  it('lists documents awaiting review from the user', async () => {
    const versionQb = {
      innerJoinAndSelect: () => versionQb,
      innerJoin: () => versionQb,
      leftJoin: () => versionQb,
      where: () => versionQb,
      andWhere: () => versionQb,
      orderBy: () => versionQb,
      take: () => versionQb,
      getMany: async () => [
        {
          id: 3,
          status: DocumentStatus.IN_REVIEW,
          createdAt: 5,
          document: {
            id: 'doc-2',
            title: 'Procedure',
            approvalDueDate: 0,
            nextReviewDate: 200,
          },
        },
      ],
    };
    const documentQb = {
      innerJoin: () => documentQb,
      where: () => documentQb,
      andWhere: () => documentQb,
      getMany: async () => [],
    };
    const source = new DocumentReviewInboxSource(
      { createQueryBuilder: () => versionQb } as never,
      { createQueryBuilder: () => documentQb } as never,
      { timeZoneOf: async () => 'America/Toronto' } as never,
    );
    const items = await source.itemsFor('reviewer-1', { now: 0, daysSoon: 3 });
    expect(items[0]).toMatchObject({
      type: 'document_review',
      route: '/plan/documents/doc-2',
      dueDate: 200,
    });
  });
});