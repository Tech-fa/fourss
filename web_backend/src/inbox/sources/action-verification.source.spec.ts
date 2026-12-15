import { ActionVerificationInboxSource } from './action-verification.source';
import { ImmediateActionStatus } from '../../common/immediate-action.entity';

describe('ActionVerificationInboxSource (AC-2)', () => {
  it('lists ready_for_verification items for the verifier', async () => {
    const qb = {
      where: () => qb,
      andWhere: () => qb,
      orderBy: () => qb,
      take: () => qb,
      getMany: async () => [
        {
          id: 'verify-1',
          description: 'Verify me',
          status: ImmediateActionStatus.READY_FOR_VERIFICATION,
          dueDate: null,
          createdAt: 1,
        },
      ],
    };
    const source = new ActionVerificationInboxSource({
      createQueryBuilder: () => qb,
    } as any);
    const items = await source.itemsFor('verifier-1', { now: 0, daysSoon: 3 });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: 'action_verification',
      route: '/tasks/immediate-actions/verify-1',
    });
  });
});