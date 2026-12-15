import { CorrectiveActionInboxSource } from './corrective-action.source';
import { NCCorrectiveActionStatus } from '../../non-conformities/entities/nc-corrective-action.entity';

describe('CorrectiveActionInboxSource (AC-2)', () => {
  it('lists OPEN corrective actions assigned to the user', async () => {
    const source = new CorrectiveActionInboxSource({
      find: async () => [
        {
          id: 'ca-1',
          title: 'Fix root cause',
          status: NCCorrectiveActionStatus.OPEN,
          dueDate: 10,
          createdAt: 1,
          nonConformity: { problemStatement: 'Spill in bay 3' },
        },
      ],
    } as any);
    const items = await source.itemsFor('assignee-1', { now: 0, daysSoon: 3 });
    expect(items[0]).toMatchObject({
      type: 'corrective_action',
      route: '/tasks/corrective-actions/ca-1',
    });
  });
});