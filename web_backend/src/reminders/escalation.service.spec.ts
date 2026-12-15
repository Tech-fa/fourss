import { BadRequestException } from '@nestjs/common';
import { ImmediateActionStatus } from '../common/immediate-action.entity';
import { ReminderDelivery } from './reminder-delivery.entity';
import { ReminderEscalation } from './reminder-escalation.entity';
import { EscalationService } from './escalation.service';
import { anchorWindow, REMINDER_SOURCE } from './reminder.logic';
import {
  immediateActionMatches,
  ImmediateActionReminderSource,
} from './sources/immediate-action.source';

const ESC_IA_L1 = 'e2010000-0001-4000-8000-000000000001';
const ESC_IA_L2 = 'e2010000-0002-4000-8000-000000000002';

function escalationRepo(seed: ReminderEscalation[] = []) {
  const rows = [...seed];
  return {
    find: jest.fn(async (opts?: { where?: Record<string, unknown> }) => {
      const where = opts?.where ?? {};
      return rows.filter((row) =>
        Object.entries(where).every(([k, v]) => (row as any)[k] === v),
      );
    }),
    findOne: jest.fn(async (opts?: { where?: Record<string, unknown> }) => {
      const where = opts?.where ?? {};
      return (
        rows.find((row) =>
          Object.entries(where).every(([k, v]) => (row as any)[k] === v),
        ) ?? null
      );
    }),
    create: jest.fn((value: ReminderEscalation) => value),
    save: jest.fn(async (value: ReminderEscalation) => {
      const index = rows.findIndex((row) => row.id === value.id);
      if (index >= 0) rows[index] = value;
      else rows.push(value);
      return value;
    }),
    rows,
  };
}

function userRepo(users: Record<string, any>) {
  const list = Object.values(users);
  return {
    findOne: jest.fn(async (opts?: { where?: Record<string, unknown> }) => {
      const where = opts?.where ?? {};
      return (
        list.find((row) =>
          Object.entries(where).every(([k, v]) => row[k] === v),
        ) ?? null
      );
    }),
    find: jest.fn(async (opts?: { where?: Record<string, unknown> }) => {
      const where = opts?.where ?? {};
      return list.filter((row) =>
        Object.entries(where).every(([k, v]) => row[k] === v),
      );
    }),
  };
}

function siteRepo(sites: Record<string, { ownerUserId?: string | null }>) {
  return {
    findOne: jest.fn(async (opts?: { where?: { id?: string } }) => {
      const site = sites[opts?.where?.id ?? ''];
      if (!site) return null;
      return { id: opts?.where?.id, ...site, deleted: false };
    }),
  };
}

function deliveryRecorder(seed: ReminderDelivery[] = []) {
  const rows = [...seed];
  return jest.fn(
    async (escalationId: string, sourceKey: string, entityId: string, day: string) => {
      if (
        rows.some(
          (row) =>
            row.ruleId === escalationId &&
            row.entityId === entityId &&
            row.anchorDay === day,
        )
      ) {
        return false;
      }
      rows.push({
        id: `d-${rows.length}`,
        ruleId: escalationId,
        sourceKey,
        entityId,
        anchorDay: day,
        sentAt: 1,
      });
      return true;
    },
  );
}

const defaultEscalations: ReminderEscalation[] = [
  {
    id: ESC_IA_L1,
    sourceKey: REMINDER_SOURCE.immediateAction,
    anchorKey: 'due_date',
    level: 1,
    overdueDays: 7,
    recipientKeys: ['manager', 'site_owner'],
    statusKeys: [ImmediateActionStatus.OPEN, ImmediateActionStatus.REJECTED],
    enabled: true,
    createdAt: 1,
    updatedAt: 1,
    deleted: false,
  },
  {
    id: ESC_IA_L2,
    sourceKey: REMINDER_SOURCE.immediateAction,
    anchorKey: 'due_date',
    level: 2,
    overdueDays: 14,
    recipientKeys: ['top_management'],
    statusKeys: [ImmediateActionStatus.OPEN, ImmediateActionStatus.REJECTED],
    enabled: true,
    createdAt: 1,
    updatedAt: 1,
    deleted: false,
  },
];

const source = new ImmediateActionReminderSource({} as any);

describe('EscalationService.collectDue', () => {
  const now7 = new Date(Date.UTC(2026, 10, 24, 8, 0, 0));
  const now14 = new Date(Date.UTC(2026, 11, 1, 8, 0, 0));
  const overdueAnchor7 =
    anchorWindow(now7, 7, 'after').from + 60 * 60 * 1000;
  const overdueAnchor14 =
    anchorWindow(now14, 14, 'after').from + 60 * 60 * 1000;

  it('notifies manager and site owner at 7 days and top management at 14 without duplicates', async () => {
    const recordDelivery = deliveryRecorder();
    const users = userRepo({
      O: { id: 'O', managerId: 'M', deleted: false, isActive: true, email: 'o@x.com' },
      M: { id: 'M', email: 'm@x.com', fname: 'M', lname: '', deleted: false, isActive: true },
      S: { id: 'S', email: 's@x.com', fname: 'S', lname: '', deleted: false, isActive: true },
      T1: {
        id: 'T1',
        email: 't1@x.com',
        fname: 'T1',
        lname: '',
        isTopManagement: true,
        isActive: true,
        deleted: false,
      },
      T2: {
        id: 'T2',
        email: 't2@x.com',
        fname: 'T2',
        lname: '',
        isTopManagement: true,
        isActive: true,
        deleted: false,
      },
    });
    const service = new EscalationService(
      escalationRepo(defaultEscalations) as any,
      users as any,
      siteRepo({ site1: { ownerUserId: 'S' } }) as any,
    );
    jest.spyOn(source, 'findDue').mockImplementation(async (rule, from, to) =>
      immediateActionMatches(
        [
          {
            id: 'ia-1',
            description: 'Overdue',
            status: ImmediateActionStatus.OPEN,
            dueDate: rule.overdueDays === 7 ? overdueAnchor7 : overdueAnchor14,
            assignedTo: { id: 'O', email: 'o@x.com', fname: 'O', lname: '' },
            siteId: 'site1',
          },
        ],
        rule,
        from,
        to,
      ),
    );
    const sources = [source];
    const day7 = await service.collectDue(now7, sources, recordDelivery);
    expect(day7.flatMap((item) => item.recipients.map((r) => r.email)).sort()).toEqual(
      ['m@x.com', 's@x.com'],
    );
    const secondPass = await service.collectDue(now7, sources, recordDelivery);
    expect(secondPass).toHaveLength(0);

    const day14 = await service.collectDue(now14, sources, recordDelivery);
    expect(day14.flatMap((item) => item.recipients.map((r) => r.email)).sort()).toEqual(
      ['t1@x.com', 't2@x.com'],
    );
  });

  it('skips level 1 when manager and site owner are missing without error', async () => {
    const recordDelivery = deliveryRecorder();
    const service = new EscalationService(
      escalationRepo(defaultEscalations) as any,
      userRepo({
        O: { id: 'O', managerId: null, deleted: false, isActive: true, email: 'o@x.com' },
      }) as any,
      siteRepo({ site1: { ownerUserId: null } }) as any,
    );
    jest.spyOn(source, 'findDue').mockImplementation(async (rule, from, to) =>
      immediateActionMatches(
        [
          {
            id: 'ia-2',
            description: 'Lonely',
            status: ImmediateActionStatus.OPEN,
            dueDate: overdueAnchor7,
            assignedTo: { id: 'O', email: 'o@x.com', fname: 'O', lname: '' },
            siteId: 'site1',
          },
        ],
        rule,
        from,
        to,
      ),
    );
    const results = await service.collectDue(now7, [source], recordDelivery);
    expect(results).toHaveLength(0);
  });
});

describe('EscalationService validation', () => {
  const sources = [source];

  it('refuses invalid escalation payloads with catalog errors', async () => {
    const repo = escalationRepo(defaultEscalations);
    const service = new EscalationService(repo as any, userRepo({}) as any, siteRepo({}) as any);
    const base = {
      sourceKey: REMINDER_SOURCE.immediateAction,
      anchorKey: 'due_date',
      level: 1 as const,
      overdueDays: 7,
      recipientKeys: ['manager'] as const,
      statusKeys: [ImmediateActionStatus.OPEN],
      enabled: true,
    };

    await expect(
      service.create(
        { ...base, recipientKeys: ['unknown' as any], overdueDays: 7 },
        sources,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ ...base, anchorKey: 'missing_anchor' }, sources),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ ...base, overdueDays: 0 }, sources),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(
        { ...base, level: 2, overdueDays: 5, recipientKeys: ['top_management'] },
        sources,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});