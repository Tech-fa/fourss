import { BadRequestException } from '@nestjs/common';
import { EmailType } from '../common/dto';
import { AuditInstanceStatus } from '../audit/entities/audit-instance.entity';
import { NCStatus } from '../non-conformities/entities/non-conformity.entity';
import { ReminderDelivery } from './reminder-delivery.entity';
import { ReminderRule } from './reminder-rule.entity';
import { ImmediateActionStatus } from '../common/immediate-action.entity';
import { EscalationService } from './escalation.service';
import { ReminderSend } from './reminder-send.entity';
import { ReminderService } from './reminder.service';
import { ImmediateActionReminderSource } from './sources/immediate-action.source';
import {
  anchorDay,
  anchorWindow,
  DEFAULT_AUDIT_REMINDER_RULE_ID,
} from './reminder.logic';
import { AuditInstanceReminderSource } from './sources/audit-instance.source';
import { NonConformityReminderSource } from './sources/non-conformity.source';

const now = new Date(Date.UTC(2026, 10, 17, 8, 0, 0));
const tomorrowMorning = Date.UTC(2026, 10, 18, 9, 0);

function rowsRepository(rows: unknown[]) {
  const qb: any = new Proxy(
    {},
    {
      get(_target, property) {
        if (property === 'then') return undefined;
        if (property === 'getMany') return async () => rows;
        return () => qb;
      },
    },
  );
  return { createQueryBuilder: () => qb };
}

function ruleRepository(seed: ReminderRule[]) {
  const rows = [...seed];
  const find = jest.fn(async (options?: { where?: Record<string, unknown> }) => {
    const where = options?.where ?? {};
    return rows.filter((row) =>
      Object.entries(where).every(([key, value]) => (row as any)[key] === value),
    );
  });
  return {
    rows,
    find,
    findOne: jest.fn(async (options?: { where?: Record<string, unknown> }) => {
      const found = await find(options);
      return found[0] ?? null;
    }),
    create: jest.fn((value: ReminderRule) => value),
    save: jest.fn(async (value: ReminderRule) => {
      const index = rows.findIndex((row) => row.id === value.id);
      if (index >= 0) rows[index] = value;
      else rows.push(value);
      return value;
    }),
  };
}

function deliveryRepository(seed: ReminderDelivery[] = []) {
  const rows = [...seed];
  return {
    rows,
    findOne: jest.fn(async (options?: { where?: Record<string, unknown> }) => {
      const where = options?.where ?? {};
      return (
        rows.find((row) =>
          Object.entries(where).every(
            ([key, value]) => (row as any)[key] === value,
          ),
        ) ?? null
      );
    }),
    insert: jest.fn(async (value: ReminderDelivery) => {
      const duplicate = rows.some(
        (row) =>
          row.ruleId === value.ruleId &&
          row.entityId === value.entityId &&
          row.anchorDay === value.anchorDay,
      );
      if (duplicate) {
        const error: any = new Error('dup');
        error.code = 'ER_DUP_ENTRY';
        throw error;
      }
      rows.push(value);
    }),
  };
}

function auditRule(enabled = true): ReminderRule {
  return {
    id: DEFAULT_AUDIT_REMINDER_RULE_ID,
    sourceKey: 'audit_instance',
    anchorKey: 'start_date',
    offsetDays: 1,
    direction: 'before',
    recipientKeys: ['team'],
    statusKeys: [AuditInstanceStatus.SCHEDULED],
    enabled,
    deleted: false,
    createdAt: 1,
    updatedAt: 1,
  };
}

function sendRepository(seed: ReminderSend[] = []) {
  const rows = [...seed];
  return {
    rows,
    createQueryBuilder: () => {
      const qb: any = {
        orderBy: () => qb,
        andWhere: () => qb,
        take: () => qb,
        skip: () => qb,
        getManyAndCount: async () => [rows, rows.length],
      };
      return qb;
    },
    insert: jest.fn(async (value: ReminderSend) => {
      rows.push(value as ReminderSend);
    }),
  };
}

function userPrefRepository(
  prefs: Record<string, 'immediate' | 'daily_digest'> = {},
) {
  return {
    find: jest.fn(async () =>
      Object.entries(prefs).map(([id, reminderDelivery]) => ({
        id,
        reminderDelivery,
      })),
    ),
    findOne: jest.fn(async (opts?: { where?: { id?: string } }) => {
      const id = opts?.where?.id ?? '';
      return {
        id,
        email: `${id}@example.com`,
        fname: 'Test',
        lname: 'User',
        locale: 'en',
        reminderDelivery: prefs[id] ?? 'immediate',
      };
    }),
  };
}

function serviceFor(input: {
  rules?: ReminderRule[];
  deliveries?: ReminderDelivery[];
  sends?: ReminderSend[];
  deliveryPrefs?: Record<string, 'immediate' | 'daily_digest'>;
  audits?: unknown[];
  nonConformities?: unknown[];
  immediateActions?: unknown[];
  escalationDeliveries?: Awaited<ReturnType<EscalationService['collectDue']>>;
}) {
  const rules = ruleRepository(input.rules ?? []);
  const deliveries = deliveryRepository(input.deliveries ?? []);
  const sends = sendRepository(input.sends ?? []);
  const users = userPrefRepository(input.deliveryPrefs ?? {});
  const queuePublisher = { sendEmail: jest.fn() };
  const userNotifications = { create: jest.fn(async () => ({})) };
  const usersService = {
    findLocalesByIds: jest.fn(async (ids: string[]) =>
      Object.fromEntries(ids.map((id) => [id, 'en'])),
    ),
  };
  const escalations = {
    collectDue: jest.fn(async () => input.escalationDeliveries ?? []),
  };
  const emailService = {
    shouldUseMinimalEmailBodies: jest.fn().mockReturnValue(false),
    minimalReminderMessage: jest.fn().mockReturnValue('You have reminders in Fourss'),
    buildReminderReplaceString: jest.fn((input: { name: string; message: string; link: string }) => ({
      name: input.name,
      message: input.message,
      link: input.link,
    })),
  };
  const sources = [
    new AuditInstanceReminderSource(rowsRepository(input.audits ?? []) as any),
    new NonConformityReminderSource(
      rowsRepository(input.nonConformities ?? []) as any,
    ),
    new ImmediateActionReminderSource(
      rowsRepository(input.immediateActions ?? []) as any,
    ),
  ];
  const service = new ReminderService(
    rules as any,
    deliveries as any,
    sends as any,
    users as any,
    sources,
    queuePublisher as any,
    userNotifications as any,
    usersService as any,
    escalations as any,
    emailService as any,
  );
  return {
    service,
    queuePublisher,
    deliveries,
    sends,
    userNotifications,
    escalations,
  };
}

describe('anchorWindow', () => {
  it('covers the UTC day the offset points at', () => {
    expect(anchorWindow(now, 1, 'before')).toEqual({
      from: Date.UTC(2026, 10, 18),
      to: Date.UTC(2026, 10, 19) - 1,
    });
    expect(anchorDay(Date.UTC(2026, 10, 18))).toBe('2026-11-18');
  });
});

describe('ReminderService.sendDueReminders', () => {
  const originalFrontendUrl = process.env.FRONTEND_URL;

  beforeEach(() => {
    process.env.FRONTEND_URL = 'https://app.example.com/';
  });

  afterEach(() => {
    process.env.FRONTEND_URL = originalFrontendUrl;
  });

  it('emails the audit team one day before a scheduled start and skips other statuses', async () => {
    const { service, queuePublisher } = serviceFor({
      rules: [auditRule()],
      audits: [
        {
          id: 'instance-1',
          auditProgramId: 'program-1',
          status: AuditInstanceStatus.SCHEDULED,
          deleted: false,
          startDate: tomorrowMorning,
          auditProgram: { title: 'Internal QMS', deleted: false },
          auditTeamMembers: [
            {
              auditPersonnel: {
                firstName: 'Ada',
                lastName: 'Lovelace',
                email: 'ada@example.com',
                deleted: false,
              },
            },
            {
              auditPersonnel: {
                firstName: 'Ada',
                lastName: 'Lovelace',
                email: 'Ada@example.com',
                deleted: false,
              },
            },
          ],
        },
        {
          id: 'instance-2',
          auditProgramId: 'program-1',
          status: AuditInstanceStatus.IN_PROGRESS,
          deleted: false,
          startDate: tomorrowMorning,
          auditProgram: { title: 'Internal QMS', deleted: false },
          auditTeamMembers: [
            {
              auditPersonnel: {
                email: 'grace@example.com',
                firstName: 'Grace',
                lastName: 'Hopper',
              },
            },
          ],
        },
      ],
    });

    await expect(service.sendDueReminders(now)).resolves.toBe(1);
    expect(queuePublisher.sendEmail).toHaveBeenCalledTimes(1);
    expect(queuePublisher.sendEmail).toHaveBeenCalledWith({
      to: 'ada@example.com',
      type: EmailType.NOTIFICATION,
      subject: 'Reminder: Internal QMS',
      replaceString: {
        name: 'Ada Lovelace',
        message:
          "Your audit 'Internal QMS' start date is tomorrow (18 Nov 2026, 09:00 UTC)",
        link: 'https://app.example.com/check/audits/program-1/instances/instance-1',
      },
    });
  });

  it('emails the responsible user when a non-conformity due date matches', async () => {
    const { service, queuePublisher } = serviceFor({
      rules: [
        {
          id: 'nc-rule',
          sourceKey: 'non_conformity',
          anchorKey: 'due_date',
          offsetDays: 1,
          direction: 'before',
          recipientKeys: ['responsible_user'],
          statusKeys: [NCStatus.OPEN],
          enabled: true,
          deleted: false,
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      nonConformities: [
        {
          id: 'nc-1',
          name: 'Missing record',
          status: NCStatus.OPEN,
          deleted: false,
          dueDate: tomorrowMorning,
          responsibleUser: {
            email: 'owner@example.com',
            fname: 'Grace',
            lname: 'Hopper',
          },
        },
        {
          id: 'nc-2',
          name: 'Closed record',
          status: NCStatus.CLOSED,
          deleted: false,
          dueDate: tomorrowMorning,
          responsibleUser: {
            email: 'closed@example.com',
            fname: 'Closed',
            lname: 'Owner',
          },
        },
      ],
    });

    await expect(service.sendDueReminders(now)).resolves.toBe(1);
    expect(queuePublisher.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'owner@example.com',
        replaceString: expect.objectContaining({
          name: 'Grace Hopper',
          message: expect.stringContaining('due date is tomorrow'),
          link: 'https://app.example.com/act/non-conformities/nc-1',
        }),
      }),
    );
  });

  it('sends nothing for a disabled rule', async () => {
    const { service, queuePublisher } = serviceFor({
      rules: [auditRule(false)],
      audits: [
        {
          id: 'instance-1',
          auditProgramId: 'program-1',
          status: AuditInstanceStatus.SCHEDULED,
          startDate: tomorrowMorning,
          auditProgram: { title: 'Internal QMS', deleted: false },
          auditTeamMembers: [
            { auditPersonnel: { email: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace' } },
          ],
        },
      ],
    });

    await expect(service.sendDueReminders(now)).resolves.toBe(0);
    expect(queuePublisher.sendEmail).not.toHaveBeenCalled();
  });

  it('does not queue a reminder that was already delivered for that day', async () => {
    const day = anchorDay(anchorWindow(now, 1, 'before').from);
    const { service, queuePublisher } = serviceFor({
      rules: [auditRule()],
      deliveries: [
        {
          id: 'delivery-1',
          ruleId: DEFAULT_AUDIT_REMINDER_RULE_ID,
          sourceKey: 'audit_instance',
          entityId: 'instance-1',
          anchorDay: day,
          sentAt: 1,
        },
      ],
      audits: [
        {
          id: 'instance-1',
          auditProgramId: 'program-1',
          status: AuditInstanceStatus.SCHEDULED,
          startDate: tomorrowMorning,
          auditProgram: { title: 'Internal QMS', deleted: false },
          auditTeamMembers: [
            { auditPersonnel: { email: 'ada@example.com', firstName: 'Ada', lastName: 'Lovelace' } },
          ],
        },
      ],
    });

    await expect(service.sendDueReminders(now)).resolves.toBe(0);
    expect(queuePublisher.sendEmail).not.toHaveBeenCalled();
  });
});

describe('ReminderService delivery channels', () => {
  it('sends in-app and email for an immediate user with an account', async () => {
    const due = tomorrowMorning;
    const { service, queuePublisher, userNotifications, sends } = serviceFor({
      rules: [
        {
          id: 'ia-rule',
          sourceKey: 'immediate_action',
          anchorKey: 'due_date',
          offsetDays: 1,
          direction: 'before',
          recipientKeys: ['assignee'],
          statusKeys: [ImmediateActionStatus.OPEN],
          enabled: true,
          deleted: false,
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      deliveryPrefs: { 'user-u': 'immediate' },
      immediateActions: [
        {
          id: 'ia-1',
          description: 'Fix guard',
          status: ImmediateActionStatus.OPEN,
          dueDate: due,
          assignedTo: {
            id: 'user-u',
            email: 'user@example.com',
            fname: 'U',
            lname: 'Ser',
          },
        },
      ],
    });
    await service.sendDueReminders(now);
    expect(userNotifications.create).toHaveBeenCalledTimes(1);
    expect(queuePublisher.sendEmail).toHaveBeenCalledTimes(1);
    const channels = sends.rows.map((row) => row.channel).sort();
    expect(channels).toEqual(['email', 'in_app']);
  });

  it('batches digest email and logs digest rows for digest users', async () => {
    const due = tomorrowMorning;
    const { service, queuePublisher, userNotifications, sends } = serviceFor({
      rules: [
        {
          id: 'r1',
          sourceKey: 'immediate_action',
          anchorKey: 'due_date',
          offsetDays: 1,
          direction: 'before',
          recipientKeys: ['assignee'],
          statusKeys: [ImmediateActionStatus.OPEN],
          enabled: true,
          deleted: false,
          createdAt: 1,
          updatedAt: 1,
        },
        {
          id: 'r2',
          sourceKey: 'immediate_action',
          anchorKey: 'due_date',
          offsetDays: 0,
          direction: 'before',
          recipientKeys: ['assignee'],
          statusKeys: [ImmediateActionStatus.OPEN],
          enabled: true,
          deleted: false,
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      deliveryPrefs: { digest: 'daily_digest', immediate: 'immediate' },
      immediateActions: [
        {
          id: 'ia-1',
          description: 'One',
          status: ImmediateActionStatus.OPEN,
          dueDate: due,
          assignedTo: { id: 'digest', email: 'digest@example.com', fname: 'D', lname: '' },
        },
        {
          id: 'ia-2',
          description: 'Two',
          status: ImmediateActionStatus.OPEN,
          dueDate: due,
          assignedTo: { id: 'digest', email: 'digest@example.com', fname: 'D', lname: '' },
        },
        {
          id: 'ia-3',
          description: 'Three',
          status: ImmediateActionStatus.OPEN,
          dueDate: Date.UTC(2026, 10, 17, 12),
          assignedTo: { id: 'digest', email: 'digest@example.com', fname: 'D', lname: '' },
        },
        {
          id: 'ia-4',
          description: 'Other',
          status: ImmediateActionStatus.OPEN,
          dueDate: due,
          assignedTo: {
            id: 'immediate',
            email: 'i@example.com',
            fname: 'I',
            lname: '',
          },
        },
      ],
    });
    await service.sendDueReminders(now);
    const digestEmails = (queuePublisher.sendEmail as jest.Mock).mock.calls.filter(
      ([payload]) => payload.to === 'digest@example.com',
    );
    expect(digestEmails).toHaveLength(1);
    expect(userNotifications.create).toHaveBeenCalledTimes(4);
    const digestRows = sends.rows.filter((row) => row.channel === 'digest');
    expect(digestRows).toHaveLength(3);
    await service.sendDueReminders(now);
    expect(queuePublisher.sendEmail).toHaveBeenCalledTimes(2);
  });
});

describe('ReminderService.create', () => {
  it('rejects an unknown date or recipient', async () => {
    const { service } = serviceFor({ rules: [] });
    const base = {
      sourceKey: 'audit_instance',
      anchorKey: 'start_date',
      offsetDays: 1,
      direction: 'before' as const,
      recipientKeys: ['team'],
      statusKeys: [AuditInstanceStatus.SCHEDULED],
      enabled: true,
    };

    await expect(
      service.create({ ...base, anchorKey: 'due_date' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ ...base, recipientKeys: ['assignee'] }),
    ).rejects.toThrow('Unknown reminder recipient');
  });
});

describe('AuditInstanceReminderSource.findDue', () => {
  it('limits the query to the rule statuses and anchor window', async () => {
    const calls: unknown[][] = [];
    const qb: any = {
      innerJoinAndSelect: jest.fn(() => qb),
      leftJoinAndSelect: jest.fn(() => qb),
      where: jest.fn(() => qb),
      andWhere: jest.fn((sql: string, params: unknown) => {
        calls.push([sql, params]);
        return qb;
      }),
      getMany: jest.fn(async () => []),
    };
    const source = new AuditInstanceReminderSource({
      createQueryBuilder: () => qb,
    } as any);
    const { from, to } = anchorWindow(now, 1, 'before');

    await source.findDue(
      {
        id: DEFAULT_AUDIT_REMINDER_RULE_ID,
        sourceKey: 'audit_instance',
        anchorKey: 'start_date',
        offsetDays: 1,
        direction: 'before',
        recipientKeys: ['team'],
        statusKeys: [AuditInstanceStatus.SCHEDULED],
        enabled: true,
      },
      from,
      to,
    );

    expect(calls).toContainEqual([
      'auditInstance.status IN (:...statuses)',
      { statuses: [AuditInstanceStatus.SCHEDULED] },
    ]);
    expect(calls).toContainEqual([
      'auditInstance.startDate BETWEEN :from AND :to',
      { from, to },
    ]);
  });
});
