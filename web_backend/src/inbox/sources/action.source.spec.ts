import { ActionInboxSource } from './action.source';
import { ActionParentRegistry } from '../../common/actions/action-parent.registry';
import {
  ImmediateAction,
  ImmediateActionStatus,
} from '../../common/immediate-action.entity';

describe('ActionInboxSource (AC-2)', () => {
  it('returns owned open actions with parent context and skips missing parents', async () => {
    const registry = new ActionParentRegistry();
    registry.register({
      type: 'nc',
      permissionSubject: 'non_conformities',
      teamOf: async () => 1,
      title: async (id) => (id === 'nc-1' ? 'NC context' : null),
      link: () => '/nc',
    });
    registry.register({
      type: 'risk',
      permissionSubject: 'risks',
      teamOf: async () => 1,
      title: async () => 'Risk context',
      link: () => '/risk',
    });

    const actions = [
      {
        id: 'a-open',
        description: 'Open NC action',
        status: ImmediateActionStatus.OPEN,
        riskId: null,
        nc: { id: 'nc-1' },
        dueDate: 1,
        createdAt: 1,
      },
      {
        id: 'a-rejected',
        description: 'Rejected risk action',
        status: ImmediateActionStatus.REJECTED,
        riskId: 'risk-1',
        nc: null,
        dueDate: 2,
        createdAt: 2,
      },
      {
        id: 'a-orphan',
        description: 'Orphan',
        status: ImmediateActionStatus.OPEN,
        riskId: null,
        nc: { id: 'missing-nc' },
        dueDate: 3,
        createdAt: 3,
      },
    ] as ImmediateAction[];

    const qb = {
      leftJoin: () => qb,
      addSelect: () => qb,
      where: () => qb,
      andWhere: () => qb,
      orderBy: () => qb,
      take: () => qb,
      getMany: async () => actions,
    };
    const repo = {
      createQueryBuilder: () => qb,
    };

    const source = new ActionInboxSource(repo as any, registry);
    const items = await source.itemsFor('user-1', { now: 0, daysSoon: 3 });
    expect(items.map((item) => item.id).sort()).toEqual(['a-open', 'a-rejected']);
    expect(items.find((item) => item.id === 'a-open')).toMatchObject({
      type: 'action',
      context: 'NC context',
      route: '/tasks/immediate-actions/a-open',
    });
  });
});