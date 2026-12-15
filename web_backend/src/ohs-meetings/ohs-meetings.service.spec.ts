import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TZDate } from '@date-fns/tz';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_OHS_MEETING } from '../evidence/evidence-record-types';
import { shouldTrackEntity } from '../history/track-changes.decorator';
import { ohsMeetingsPermission } from '../permissions/permissions';
import {
  Signature,
  SignatureMeaning,
  SignatureMethod,
} from '../signatures/signature.entity';
import { BulkInviteMode } from './dtos';
import { OhsMeetingAgendaItem } from './entities/ohs-meeting-agenda-item.entity';
import {
  OhsMeetingAttendee,
  OhsMeetingAttendanceMode,
} from './entities/ohs-meeting-attendee.entity';
import { OhsMeetingInput } from './entities/ohs-meeting-input.entity';
import {
  OhsMeeting,
  OhsMeetingFormat,
  OhsMeetingStatus,
} from './entities/ohs-meeting.entity';
import { OhsMeetingEvidenceRegistration } from '../evidence/registrations/ohs-meeting.evidence-registration';
import {
  attendanceRatePercent,
  buildAnnualStatus,
  RECORD_TYPE_OHS_MEETING,
} from './ohs-meetings.logic';
import { DEFAULT_AGENDA_TOPICS } from './ohs-meetings.errors';
import { OhsMeetingsService } from './ohs-meetings.service';

function build() {
  const meetings: OhsMeeting[] = [];
  const agenda: OhsMeetingAgendaItem[] = [];
  const attendees: OhsMeetingAttendee[] = [];
  const inputs: OhsMeetingInput[] = [];
  const signatures: Signature[] = [];
  const actionParentRegistry = new ActionParentRegistry();
  const evidenceRegistry = new EvidenceRecordRegistry();
  const evidenceLinkService = { applyRules: jest.fn(async () => undefined) };
  const exportService = {
    pdf: jest.fn(async () => Buffer.from('%PDF-1.4')),
  };
  const localFileService = {
    saveBytes: jest.fn(async () => ({
      fileId: 'file-1',
      name: 'minutes.pdf',
      size: 10,
      contentType: 'application/pdf',
      url: 'http://localhost/files/x',
    })),
  };
  const signatureService = {
    registerRecordType: jest.fn(),
    sign: jest.fn(async (input) => {
      const row = {
        id: `sig-${signatures.length}`,
        recordType: input.recordType,
        recordId: input.recordId,
        recordVersion: input.recordVersion,
        signerId: input.signerId,
        meaning: input.meaning,
        signedAt: Date.now(),
      } as Signature;
      signatures.push(row);
      return row;
    }),
  };
  const permissionService = {
    hasPermissions: jest.fn(async (_user: { teamIds: number[] }, subject: string, actions: string[]) => {
      if (subject === ohsMeetingsPermission.subject) {
        const acts = actions.includes('approve') ? ['approve', ...actions] : actions;
        return { hasPermission: true, teamIds: [1], actions: acts };
      }
      return { hasPermission: true, teamIds: [1] };
    }),
  };
  const teamService = {
    findById: jest.fn(async (id: number) =>
      id === 1 ? { id: 1, deleted: false } : null,
    ),
  };
  const sitesService = {
    assertSiteLink: jest.fn(async () => undefined),
    timeZoneOf: jest.fn(async () => 'America/Toronto'),
  };
  const users: Record<string, any> = {
    'tm-1': { id: 'tm-1', isTopManagement: true, deleted: false, isActive: true },
    'tm-bad': { id: 'tm-bad', isTopManagement: false, deleted: false, isActive: true },
    'u1': { id: 'u1', isTopManagement: false, deleted: false, isActive: true, primarySiteId: 'site-a' },
    'u2': { id: 'u2', isTopManagement: false, deleted: false, isActive: true, primarySiteId: 'site-a' },
    'approver': { id: 'approver', isTopManagement: true, deleted: false, isActive: true },
  };
  const userRepository = {
    findOne: jest.fn(async ({ where }: any) => users[where.id] ?? null),
    find: jest.fn(async ({ where }: any) => {
      if (where.primarySiteId) {
        return Object.values(users).filter(
          (u) => u.primarySiteId === where.primarySiteId && u.isActive,
        );
      }
      if (where.isActive) {
        return Object.values(users).filter((u) => u.isActive);
      }
      return [];
    }),
  };
  const teamMemberRepository = { find: jest.fn(async () => []) };
  const immediateActionRepository = {
    find: jest.fn(async ({ where }: any) => {
      if (where.parentType === 'ohs_meeting_input') {
        return where.parentId === 'input-action'
          ? [{ parentId: 'input-action', parentType: 'ohs_meeting_input' }]
          : [];
      }
      return [];
    }),
  };
  const meetingRepository = {
    create: jest.fn((row: OhsMeeting) => row),
    save: jest.fn(async (row: OhsMeeting) => {
      const i = meetings.findIndex((m) => m.id === row.id);
      if (i >= 0) meetings[i] = row;
      else meetings.push(row);
      return row;
    }),
    findOne: jest.fn(async (opts: any) => {
      const id = opts.where?.id;
      const row = meetings.find((m) => m.id === id && !m.deleted);
      if (!row) return null;
      if (opts.relations?.includes('leader')) {
        return {
          ...row,
          leader: users[row.leaderId],
        };
      }
      return row;
    }),
    find: jest.fn(async (opts: any) => {
      const teamFilter = opts.where?.teamId;
      const teamIds =
        teamFilter?._value ?? teamFilter?._type === 'in'
          ? teamFilter
          : teamFilter;
      return meetings.filter((m) => {
        if (m.deleted) return false;
        if (opts.where?.deleted === false && m.deleted) return false;
        if (teamFilter?._type === 'in' && Array.isArray(teamFilter._value)) {
          return teamFilter._value.includes(m.teamId);
        }
        if (typeof teamFilter === 'number') {
          return m.teamId === teamFilter;
        }
        return true;
      });
    }),
    createQueryBuilder: jest.fn(() => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getCount: jest.fn(async () => meetings.filter((m) => !m.deleted).length),
      getMany: jest.fn(async () => meetings.filter((m) => !m.deleted)),
    })),
  };
  const agendaRepository = {
    create: jest.fn((row: OhsMeetingAgendaItem) => row),
    save: jest.fn(async (rows: OhsMeetingAgendaItem | OhsMeetingAgendaItem[]) => {
      const list = Array.isArray(rows) ? rows : [rows];
      for (const row of list) {
        const i = agenda.findIndex((a) => a.id === row.id);
        if (i >= 0) agenda[i] = row;
        else agenda.push(row);
      }
      return list;
    }),
    find: jest.fn(async ({ where, order }: any) =>
      agenda
        .filter((a) => a.meetingId === where.meetingId && !a.deleted)
        .sort((a, b) =>
          order?.sortOrder === 'ASC' ? a.sortOrder - b.sortOrder : 0,
        ),
    ),
  };
  const attendeeRepository = {
    create: jest.fn((row: OhsMeetingAttendee) => row),
    save: jest.fn(async (rows: OhsMeetingAttendee | OhsMeetingAttendee[]) => {
      const list = Array.isArray(rows) ? rows : [rows];
      for (const row of list) {
        const i = attendees.findIndex((a) => a.id === row.id);
        if (i >= 0) attendees[i] = row;
        else attendees.push(row);
      }
      return list;
    }),
    find: jest.fn(async ({ where, relations }: any) => {
      let rows = attendees.filter(
        (a) =>
          a.meetingId === where.meetingId &&
          !a.deleted &&
          (where.invited === undefined || a.invited === where.invited) &&
          (where.userId === undefined || a.userId === where.userId),
      );
      if (relations?.includes('user')) {
        rows = rows.map((a) => ({
          ...a,
          user: a.userId ? users[a.userId] : null,
        }));
      }
      return rows;
    }),
    findOne: jest.fn(async ({ where }: any) =>
      attendees.find(
        (a) =>
          !a.deleted &&
          (where.id === undefined || a.id === where.id) &&
          (where.meetingId === undefined || a.meetingId === where.meetingId) &&
          (where.userId === undefined || a.userId === where.userId) &&
          (where.invited === undefined || a.invited === where.invited),
      ) ?? null,
    ),
  };
  const inputRepository = {
    create: jest.fn((row: OhsMeetingInput) => row),
    save: jest.fn(async (row: OhsMeetingInput) => {
      const i = inputs.findIndex((x) => x.id === row.id);
      if (i >= 0) inputs[i] = row;
      else inputs.push(row);
      return row;
    }),
    find: jest.fn(async ({ where }: any) =>
      inputs.filter((i) => i.meetingId === where.meetingId && !i.deleted),
    ),
    findOne: jest.fn(async (opts: any) => {
      const where = opts.where ?? {};
      const row = inputs.find(
        (i) =>
          (where.id === undefined || i.id === where.id) &&
          (where.meetingId === undefined || i.meetingId === where.meetingId) &&
          !i.deleted,
      );
      if (!row) return null;
      if (opts.relations?.includes('meeting')) {
        const meeting = meetings.find((m) => m.id === row.meetingId);
        return { ...row, meeting };
      }
      return row;
    }),
  };
  const signatureRepository = {
    find: jest.fn(async () => signatures),
    findOne: jest.fn(async () => null),
  };
  const queuePublisher = { publish: jest.fn() };

  const service = new OhsMeetingsService(
    meetingRepository as any,
    agendaRepository as any,
    attendeeRepository as any,
    inputRepository as any,
    userRepository as any,
    teamMemberRepository as any,
    immediateActionRepository as any,
    signatureRepository as any,
    permissionService as any,
    teamService as any,
    sitesService as any,
    actionParentRegistry,
    evidenceLinkService as any,
    signatureService as any,
    exportService as any,
    localFileService as any,
    queuePublisher as any,
  );

  const evidenceRegistration = new OhsMeetingEvidenceRegistration(
    evidenceRegistry,
    meetingRepository as any,
  );

  return {
    service,
    meetings,
    agenda,
    attendees,
    inputs,
    signatures,
    actionParentRegistry,
    evidenceRegistry,
    evidenceRegistration,
    evidenceLinkService,
    exportService,
    signatureService,
    userRepository,
    permissionService,
    queuePublisher,
    teamMemberRepository,
  };
}

const user = { id: 'handler', teamIds: [1] };

function errorCode(err: unknown): string {
  const body = (err as BadRequestException).getResponse() as {
    key?: string;
  };
  return body.key ?? '';
}

describe('OhsMeetingsService', () => {
  it('tracks changes on core entities (AC-6)', () => {
    expect(shouldTrackEntity(OhsMeeting)).toBe(true);
    expect(shouldTrackEntity(OhsMeetingAttendee)).toBe(true);
  });

  it('creates default agenda and bulk site invite without duplicates (AC-1)', async () => {
    const { service, agenda, attendees } = build();
    await service.onModuleInit();
    const past = Date.now() - 86_400_000;
    const created = await service.create(
      {
        title: 'Annual',
        meetingDate: past,
        location: 'Hall',
        siteId: 'site-a',
        teamId: 1,
        format: OhsMeetingFormat.IN_PERSON,
        leaderId: 'tm-1',
      },
      user,
    );
    expect(agenda.filter((a) => a.meetingId === created.id)).toHaveLength(6);
    expect(agenda.map((a) => a.topic)).toEqual([...DEFAULT_AGENDA_TOPICS]);
    await service.bulkInvite(
      created.id,
      { mode: BulkInviteMode.SITE },
      user,
    );
    const afterFirst = attendees.filter((a) => a.meetingId === created.id).length;
    await service.bulkInvite(
      created.id,
      { mode: BulkInviteMode.SITE },
      user,
    );
    const afterSecond = attendees.filter((a) => a.meetingId === created.id).length;
    expect(afterSecond).toBe(afterFirst);
    expect(afterFirst).toBe(2);
  });

  it('refuses held transitions with distinct errors (AC-2)', async () => {
    const { service, meetings, attendees } = build();
    await service.onModuleInit();
    const id = 'm-held';
    const future = Date.now() + 86_400_000 * 30;
    meetings.push({
      id,
      title: 'T',
      year: 2026,
      meetingDate: future,
      location: 'L',
      siteId: null,
      teamId: 1,
      format: OhsMeetingFormat.IN_PERSON,
      leaderId: 'tm-bad',
      status: OhsMeetingStatus.PLANNED,
      minutes: '',
      createdById: 'handler',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deleted: false,
    } as OhsMeeting);

    const codes: string[] = [];
    const pushCode = async () => {
      try {
        await service.markHeld(id, user);
      } catch (e) {
        codes.push(errorCode(e));
      }
    };
    await pushCode();
    meetings[0].leaderId = 'tm-1';
    await pushCode();
    meetings[0].meetingDate = Date.now() - 1000;
    await pushCode();
    attendees.push({
      id: 'a1',
      meetingId: id,
      userId: 'u1',
      invited: true,
      attended: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deleted: false,
    } as OhsMeetingAttendee);
    meetings[0].minutes = '';
    await pushCode();
    expect([...new Set(codes)].sort()).toEqual(
      ['OHS_MEETING_002', 'OHS_MEETING_003', 'OHS_MEETING_004', 'OHS_MEETING_005'].sort(),
    );
    meetings[0].minutes = 'Done';
    const held = await service.markHeld(id, user);
    expect(held.status).toBe(OhsMeetingStatus.HELD);
  });

  it('computes attendance rate and signature times (AC-3)', async () => {
    expect(attendanceRatePercent(40, 31)).toBe(77.5);
    const { service, meetings, attendees, signatures } = build();
    await service.onModuleInit();
    const id = 'm-rate';
    meetings.push({
      id,
      title: 'Rate',
      year: 2026,
      meetingDate: Date.now() - 1000,
      location: 'L',
      teamId: 1,
      format: OhsMeetingFormat.HYBRID,
      leaderId: 'tm-1',
      status: OhsMeetingStatus.HELD,
      minutes: 'm',
      createdById: 'handler',
      createdAt: Date.now(),
      updatedAt: 12345,
      deleted: false,
    } as OhsMeeting);
    for (let i = 0; i < 40; i++) {
      const attended = i < 31;
      attendees.push({
        id: `att-${i}`,
        meetingId: id,
        userId: `usr-${i}`,
        invited: true,
        attended,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        deleted: false,
      } as OhsMeetingAttendee);
      if (i < 25) {
        signatures.push({
          recordType: RECORD_TYPE_OHS_MEETING,
          recordId: id,
          signerId: `usr-${i}`,
          meaning: SignatureMeaning.ATTENDED,
          signedAt: 1000 + i,
        } as Signature);
      }
    }
    const detail = await service.findOne(id, user);
    expect(detail.attendanceRate).toBe(77.5);
    const signed = detail.attendees?.filter((a) => a.signed) ?? [];
    expect(signed.length).toBe(25);
    expect(signed[0].signedAt).toBe(1000);
  });

  it('approval rules, PDF and immutability (AC-4)', async () => {
    const { service, meetings, inputs, exportService, permissionService } = build();
    await service.onModuleInit();
    const id = 'm-appr';
    meetings.push({
      id,
      title: 'Appr',
      year: 2026,
      meetingDate: Date.now() - 1000,
      location: 'L',
      teamId: 1,
      format: OhsMeetingFormat.IN_PERSON,
      leaderId: 'tm-1',
      status: OhsMeetingStatus.HELD,
      minutes: 'minutes text',
      createdById: 'handler',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deleted: false,
    } as OhsMeeting);
    inputs.push({
      id: 'inp-open',
      meetingId: id,
      input: 'Q?',
      anonymous: false,
      isWorker: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deleted: false,
    } as OhsMeetingInput);
    await expect(
      service.approveMinutes(
        id,
        { method: SignatureMethod.TYPED, typedName: 'Boss' },
        { id: 'approver', teamIds: [1] },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await service.updateInput(id, 'inp-open', { response: 'answered' }, user);
    permissionService.hasPermissions.mockImplementationOnce(async () => ({
      hasPermission: true,
      teamIds: [1],
    }));
    await expect(
      service.approveMinutes(
        id,
        { method: SignatureMethod.TYPED, typedName: 'X' },
        { id: 'tm-bad', teamIds: [1] },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    const approved = await service.approveMinutes(
      id,
      { method: SignatureMethod.TYPED, typedName: 'President' },
      { id: 'approver', teamIds: [1] },
    );
    expect(exportService.pdf).toHaveBeenCalled();
    expect(approved.status).toBe(OhsMeetingStatus.MINUTES_APPROVED);
    expect(approved.minutesFileId).toBe('file-1');
    await expect(
      service.update(id, { title: 'Nope' }, user),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('annual status and evidence registration (AC-5, AC-6)', async () => {
    const heldMs = new TZDate(2026, 10, 20, 10, 0, 0, 0, 'America/Toronto').getTime();
    const asOf = new TZDate(2028, 0, 15, 12, 0, 0, 0, 'America/Toronto').getTime();
    const status = buildAnnualStatus(
      [
        {
          id: 'm-2026',
          meetingDate: heldMs,
          siteId: null,
          status: OhsMeetingStatus.HELD,
          teamId: 1,
        },
      ],
      asOf,
    );
    expect(status.warning).toBe(true);
    expect(status.monthsSinceLast).toBe(13);
    const y2026 = status.entries.find((e) => e.year === 2026 && e.siteId === null);
    const y2027 = status.entries.find((e) => e.year === 2027 && e.siteId === null);
    expect(y2026?.held).toBe(true);
    expect(y2027?.held).toBe(false);

    const { evidenceRegistry, evidenceRegistration } = build();
    evidenceRegistration.onModuleInit();
    const def = evidenceRegistry.get(EVIDENCE_RECORD_OHS_MEETING);
    expect(def?.permissionSubject).toBe(ohsMeetingsPermission.subject);
    expect(def?.defaultClauses).toEqual([
      'cor:8.2',
      'iso-45001:5.4',
      'iso-45001:7.4.1',
    ]);
    expect(def?.link('x')).toBe('/plan/ohs-meetings/x');
  });

  it('scopes list to user teams (AC-6)', async () => {
    const { service, meetings } = build();
    await service.onModuleInit();
    meetings.push(
      {
        id: 't1',
        title: 'T1',
        year: 2026,
        meetingDate: 1,
        location: 'L',
        teamId: 1,
        format: OhsMeetingFormat.VIRTUAL,
        leaderId: 'tm-1',
        status: OhsMeetingStatus.PLANNED,
        createdById: 'handler',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
      } as OhsMeeting,
      {
        id: 't2',
        title: 'T2',
        year: 2026,
        meetingDate: 1,
        location: 'L',
        teamId: 2,
        format: OhsMeetingFormat.VIRTUAL,
        leaderId: 'tm-1',
        status: OhsMeetingStatus.PLANNED,
        createdById: 'handler',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
      } as OhsMeeting,
    );
    await expect(service.findOne('t2', user)).rejects.toBeInstanceOf(NotFoundException);
    const one = await service.findOne('t1', user);
    expect(one.id).toBe('t1');
  });

  it('supports bulk invite all, sign-in, agenda and notifications', async () => {
    const { service, meetings, attendees, queuePublisher } = build();
    await service.onModuleInit();
    const past = Date.now() - 86_400_000;
    const created = await service.create(
      {
        title: 'All staff',
        meetingDate: past,
        location: 'HQ',
        teamId: 1,
        format: OhsMeetingFormat.HYBRID,
        leaderId: 'tm-1',
      },
      user,
    );
    await service.bulkInvite(
      created.id,
      { mode: BulkInviteMode.ALL },
      user,
    );
    expect(attendees.filter((a) => a.meetingId === created.id).length).toBeGreaterThan(
      0,
    );
    expect(queuePublisher.publish).toHaveBeenCalled();
    const guest = await service.addExternalAttendee(
      created.id,
      { externalName: 'Contractor' },
      user,
    );
    expect(guest.attendees?.some((a) => a.externalName === 'Contractor')).toBe(
      true,
    );
    await service.replaceAgenda(
      created.id,
      [{ topic: 'Custom topic', presenter: 'CEO', minutesAllotted: 10 }],
      user,
    );
    const invited = attendees.find(
      (a) => a.meetingId === created.id && a.userId === 'u1',
    );
    if (invited) {
      await service.signIn(
        created.id,
        {
          method: SignatureMethod.TYPED,
          typedName: 'User One',
          attendanceMode: OhsMeetingAttendanceMode.VIRTUAL,
        },
        { id: 'u1', teamIds: [1] },
      );
    }
    const notify = await service.getNotificationInfo({
      subject: ohsMeetingsPermission.subject,
      entityId: created.id,
      method: 'inviteAttendees',
      userId: user.id,
    });
    expect(notify.skip).toBe(false);
    const status = await service.annualStatus(user, Date.now());
    expect(status.entries.length).toBeGreaterThan(0);
    await service.remove(created.id, user);
    expect(meetings.find((m) => m.id === created.id)?.deleted).toBe(true);
  });

  it('updates meetings and bulk-invites by site and teams', async () => {
    const {
      service,
      meetings,
      attendees,
      teamMemberRepository,
      actionParentRegistry,
      inputs: inputRows,
    } = build();
    await service.onModuleInit();
    meetings.push({
      id: 'm-site',
      title: 'Site meet',
      year: 2026,
      meetingDate: Date.now() - 1000,
      location: 'L',
      siteId: 'site-a',
      teamId: 1,
      format: OhsMeetingFormat.IN_PERSON,
      leaderId: 'tm-1',
      status: OhsMeetingStatus.PLANNED,
      minutes: 'draft',
      createdById: 'handler',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      deleted: false,
    } as OhsMeeting);
    const updated = await service.update(
      'm-site',
      { title: 'Renamed', minutes: 'longer minutes' },
      user,
    );
    expect(updated.title).toBe('Renamed');
    await service.bulkInvite('m-site', { mode: BulkInviteMode.SITE }, user);
    expect(attendees.filter((a) => a.meetingId === 'm-site').length).toBe(2);
    teamMemberRepository.find.mockResolvedValueOnce([
      { userId: 'u1', teamId: 5 },
      { userId: 'u2', teamId: 5 },
    ]);
    await service.bulkInvite(
      'm-site',
      { mode: BulkInviteMode.TEAMS, teamIds: [5] },
      user,
    );
    const list = await service.findAll(
      user,
      { page: 1, perPage: 10 },
      { search: 'Rename' },
    );
    expect(list.data.length).toBeGreaterThan(0);
    const siteMeeting = meetings.find((m) => m.id === 'm-site')!;
    siteMeeting.status = OhsMeetingStatus.MINUTES_APPROVED;
    inputRows.push({
      id: 'inp-mutable',
      meetingId: 'm-site',
      input: 'x',
      anonymous: false,
      isWorker: true,
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as OhsMeetingInput);
    await expect(
      actionParentRegistry.get('ohs_meeting_input')!.assertMutable!('inp-mutable'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});