import { ActionChangeRequestInboxSource } from './action-change-request.source';
import { ActionChangeRequestStatus } from '../../common/actions/action-change-request.entity';

describe('ActionChangeRequestInboxSource (AC-2)', () => {
  it('returns pending requests awaiting the decider', async () => {
    const source = new ActionChangeRequestInboxSource({
      find: async () => [
        {
          id: 'cr-1',
          type: 'owner',
          status: ActionChangeRequestStatus.PENDING,
          createdAt: 1,
          action: {
            id: 'act-1',
            description: 'Change owner',
            dueDate: 2,
            verifiedBy: { id: 'decider-1' },
            createdBy: { id: 'creator-1' },
          },
        },
        {
          id: 'cr-2',
          type: 'due_date',
          status: ActionChangeRequestStatus.PENDING,
          createdAt: 2,
          action: {
            id: 'act-2',
            description: 'Other',
            dueDate: null,
            verifiedBy: null,
            createdBy: { id: 'creator-2' },
          },
        },
      ],
    } as any);

    const items = await source.itemsFor('decider-1', { now: 0, daysSoon: 3 });
    expect(items.map((item) => item.id)).toEqual(['cr-1']);
    expect(items[0].route).toBe('/tasks/immediate-actions/act-1');
  });
});