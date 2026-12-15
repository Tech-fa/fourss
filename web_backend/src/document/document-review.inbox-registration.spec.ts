import { InboxSourceRegistry } from '../inbox/inbox-source.registry';
import { DocumentReviewInboxRegistration } from './document-review.inbox-registration';
import { fromLocalDate } from '../util/deadline';

describe('DocumentReviewInboxRegistration', () => {
  it('returns inbox items for owned documents due within 30 days', async () => {
    const registry = new InboxSourceRegistry();
    const toronto = 'America/Toronto';
    const now = fromLocalDate('2027-01-01', toronto);
    const dueSoon = fromLocalDate('2027-01-15', toronto);
    const documentRepository = {
      createQueryBuilder: () => ({
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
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
      }),
    };
    const sitesService = { timeZoneOf: jest.fn(async () => toronto) };
    const registration = new DocumentReviewInboxRegistration(
      registry,
      documentRepository as never,
      sitesService as never,
    );
    registration.onModuleInit();
    const source = registry.get('document_review');
    expect(source?.kind).toBe('review');
    const items = await source!.itemsFor('owner-1', { now, daysSoon: 30 });
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('doc-1');
    expect(items[0].route).toBe('/plan/documents/doc-1');
  });
});