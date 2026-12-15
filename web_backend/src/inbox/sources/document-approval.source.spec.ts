import { DocumentApprovalInboxSource } from './document-approval.source';
import { DocumentStatus } from '../../document/document.enums';

describe('DocumentApprovalInboxSource (AC-2)', () => {
  it('lists documents awaiting approval from the user', async () => {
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
          id: 9,
          status: DocumentStatus.READY_FOR_APPROVAL,
          createdAt: 1,
          document: {
            id: 'doc-1',
            title: 'Safety policy',
            approvalDueDate: 100,
            dueDate: 0,
          },
        },
      ],
    };
    const source = new DocumentApprovalInboxSource({
      createQueryBuilder: () => qb,
    } as any);
    const items = await source.itemsFor('approver-1', { now: 0, daysSoon: 3 });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: 'document_approval',
      route: '/plan/documents/doc-1',
      dueDate: 100,
    });
  });
});