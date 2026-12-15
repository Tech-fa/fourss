import { Logger } from '@nestjs/common';
import { InboxService } from './inbox.service';
import { InboxSourceRegistry } from './inbox-source.registry';
import { getLocalStartOfDay } from '../util/helper-util';

describe('InboxService (AC-1, AC-3)', () => {
  const startOfToday = getLocalStartOfDay(Date.UTC(2026, 5, 15, 12, 0, 0));
  const now = startOfToday + 12 * 60 * 60 * 1000;
  const day = 24 * 60 * 60 * 1000;

  function buildService(
    sources: Array<{
      type: string;
      kind: 'action' | 'training';
      items: Parameters<InboxSourceRegistry['register']>[0]['itemsFor'] extends (
        ...args: infer _A
      ) => infer R
        ? Awaited<R>
        : never;
      throws?: boolean;
    }>,
  ) {
    const registry = new InboxSourceRegistry();
    for (const source of sources) {
      registry.register({
        type: source.type,
        labelKey: `inbox.sources.${source.type}`,
        kind: source.kind,
        itemsFor: source.throws
          ? async () => {
              throw new Error('boom');
            }
          : async () => source.items,
      });
    }
    return new InboxService(registry);
  }

  it('sorts by urgency then due date then createdAt (AC-1)', async () => {
    const service = buildService([
      {
        type: 'fixture',
        kind: 'action',
        items: [
          {
            type: 'fixture',
            id: 'scheduled-30',
            title: 'scheduled 30',
            route: '/x',
            dueDate: startOfToday + 30 * day,
            status: null,
            createdAt: 1,
          },
          {
            type: 'fixture',
            id: 'no-due-new',
            title: 'no due new',
            route: '/x',
            dueDate: null,
            status: null,
            createdAt: 500,
          },
          {
            type: 'fixture',
            id: 'no-due-old',
            title: 'no due old',
            route: '/x',
            dueDate: null,
            status: null,
            createdAt: 100,
          },
          {
            type: 'fixture',
            id: 'overdue-10',
            title: 'overdue 10',
            route: '/x',
            dueDate: startOfToday - 10 * day,
            status: null,
            createdAt: 2,
          },
          {
            type: 'fixture',
            id: 'overdue-1',
            title: 'overdue 1',
            route: '/x',
            dueDate: startOfToday - day,
            status: null,
            createdAt: 3,
          },
          {
            type: 'fixture',
            id: 'due-soon-today',
            title: 'due soon today',
            route: '/x',
            dueDate: startOfToday,
            status: null,
            createdAt: 4,
          },
          {
            type: 'fixture',
            id: 'due-soon-2',
            title: 'due soon 2',
            route: '/x',
            dueDate: startOfToday + 2 * day,
            status: null,
            createdAt: 5,
          },
        ],
      },
    ]);

    const items = await service.list('user-1', { now, daysSoon: 3 });
    expect(items.map((item) => item.id)).toEqual([
      'overdue-10',
      'overdue-1',
      'due-soon-today',
      'due-soon-2',
      'scheduled-30',
      'no-due-new',
      'no-due-old',
    ]);
    for (const item of items) {
      expect(item).toMatchObject({
        type: expect.any(String),
        kind: expect.any(String),
        id: expect.any(String),
        title: expect.any(String),
        route: expect.any(String),
        labelKey: expect.any(String),
      });
      expect(item).toHaveProperty('context');
      expect(item).toHaveProperty('dueDate');
      expect(item).toHaveProperty('status');
      expect(item).toHaveProperty('urgency');
    }
  });

  it('skips failing sources, aggregates summary, and filters (AC-3)', async () => {
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const service = buildService([
      {
        type: 'training_test',
        kind: 'training',
        items: [
          {
            type: 'training_test',
            id: 't1',
            title: 'Training',
            route: '/training/1',
            dueDate: startOfToday - day,
            status: null,
            createdAt: 1,
          },
        ],
      },
      {
        type: 'broken',
        kind: 'action',
        items: [],
        throws: true,
      },
      {
        type: 'scheduled_only',
        kind: 'action',
        items: [
          {
            type: 'scheduled_only',
            id: 's1',
            title: 'Later',
            route: '/x',
            dueDate: startOfToday + 10 * day,
            status: null,
            createdAt: 2,
          },
        ],
      },
    ]);

    const all = await service.list('user-1', { now, daysSoon: 3 });
    expect(all).toHaveLength(2);
    expect(warnSpy).toHaveBeenCalled();

    const summary = await service.summary('user-1', { now, daysSoon: 3 });
    expect(summary).toEqual({ total: 2, overdue: 1, dueSoon: 0 });

    const trainingOnly = await service.list('user-1', {
      now,
      daysSoon: 3,
      kind: 'training',
    });
    expect(trainingOnly).toHaveLength(1);
    expect(trainingOnly[0].kind).toBe('training');

    const overdueOnly = await service.list('user-1', {
      now,
      daysSoon: 3,
      due: 'overdue',
    });
    expect(overdueOnly.map((item) => item.id)).toEqual(['t1']);

    warnSpy.mockRestore();
  });
});