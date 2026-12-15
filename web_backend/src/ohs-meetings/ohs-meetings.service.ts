import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { TZDate } from '@date-fns/tz';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import { ImmediateAction } from '../common/immediate-action.entity';
import { LocalFileService } from '../common/local-file.service';
import { PaginationDto } from '../common/pagination';
import { EvidenceLinkService } from '../evidence/evidence-link.service';
import { EVIDENCE_RECORD_OHS_MEETING } from '../evidence/evidence-record-types';
import { ExportService } from '../export/export.service';
import { formatTorontoDateTime } from '../export/export-datetime';
import {
  NotificationInfoParam,
  NotificationInfoResponse,
  NotificationRecipient,
} from '../notification/notification-handler/dto';
import { NotificationInfo } from '../notification/notification-handler/notification.interface';
import { Events } from '../queue/queue-constants';
import { QueuePublisher } from '../queue/queue.publisher';
import { UserRequest } from '../permissions/dto';
import { PermissionService } from '../permissions/permission.service';
import { ohsMeetingsPermission } from '../permissions/permissions';
import { SitesService } from '../sites/sites.service';
import {
  Signature,
  SignatureMeaning,
  SignatureMethod,
} from '../signatures/signature.entity';
import { SignatureService } from '../signatures/signature.service';
import { TeamMember } from '../teams/team-member.entity';
import { TeamService } from '../teams/team.service';
import { DEFAULT_TIME_ZONE } from '../util/deadline';
import { User } from '../user/user.entity';
import {
  AddExternalAttendeeDto,
  AgendaItemInputDto,
  ApproveOhsMeetingMinutesDto,
  BulkInviteAttendeesDto,
  BulkInviteMode,
  CreateOhsMeetingDto,
  CreateOhsMeetingInputDto,
  OhsMeetingAnnualStatusResponseDto,
  OhsMeetingAttendeeDto,
  OhsMeetingInputDto,
  OhsMeetingListQueryDto,
  OhsMeetingListResponseDto,
  OhsMeetingResponseDto,
  OhsMeetingSignInDto,
  UpdateAttendeeDto,
  UpdateOhsMeetingDto,
  UpdateOhsMeetingInputDto,
} from './dtos';
import { OhsMeetingAgendaItem } from './entities/ohs-meeting-agenda-item.entity';
import { OhsMeetingAttendee } from './entities/ohs-meeting-attendee.entity';
import { OhsMeetingInput } from './entities/ohs-meeting-input.entity';
import {
  OhsMeeting,
  OhsMeetingStatus,
} from './entities/ohs-meeting.entity';
import {
  attendanceRatePercent,
  buildAnnualStatus,
  meetingCalendarYear,
  RECORD_TYPE_OHS_MEETING,
} from './ohs-meetings.logic';
import {
  DEFAULT_AGENDA_TOPICS,
  ohsMeetingHttpError,
} from './ohs-meetings.errors';
import { ohsMeetingMinutesTemplate } from './templates/ohs-meeting-minutes.template';

@Injectable()
export class OhsMeetingsService implements NotificationInfo, OnModuleInit {
  private readonly logger = new Logger(OhsMeetingsService.name);

  constructor(
    @InjectRepository(OhsMeeting)
    private readonly meetingRepository: Repository<OhsMeeting>,
    @InjectRepository(OhsMeetingAgendaItem)
    private readonly agendaRepository: Repository<OhsMeetingAgendaItem>,
    @InjectRepository(OhsMeetingAttendee)
    private readonly attendeeRepository: Repository<OhsMeetingAttendee>,
    @InjectRepository(OhsMeetingInput)
    private readonly inputRepository: Repository<OhsMeetingInput>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(TeamMember)
    private readonly teamMemberRepository: Repository<TeamMember>,
    @InjectRepository(ImmediateAction)
    private readonly immediateActionRepository: Repository<ImmediateAction>,
    @InjectRepository(Signature)
    private readonly signatureRepository: Repository<Signature>,
    private readonly permissionService: PermissionService,
    private readonly teamService: TeamService,
    private readonly sitesService: SitesService,
    private readonly actionParentRegistry: ActionParentRegistry,
    private readonly evidenceLinkService: EvidenceLinkService,
    private readonly signatureService: SignatureService,
    private readonly exportService: ExportService,
    private readonly localFileService: LocalFileService,
    private readonly queuePublisher: QueuePublisher,
  ) {}

  async onModuleInit(): Promise<void> {
    this.signatureService.registerRecordType({
      type: RECORD_TYPE_OHS_MEETING,
      permissionSubject: ohsMeetingsPermission.subject,
      teamOf: async (recordId) => {
        const row = await this.meetingRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      currentVersion: async (recordId) => {
        const row = await this.meetingRepository.findOne({
          where: { id: recordId, deleted: false },
        });
        if (!row) {
          throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_001'));
        }
        return {
          version: `updated:${row.updatedAt}`,
          content: { minutes: row.minutes ?? '' },
        };
      },
      meanings: [SignatureMeaning.ATTENDED, SignatureMeaning.APPROVED],
      allowDirect: false,
    });

    this.actionParentRegistry.register({
      type: 'ohs_meeting_input',
      permissionSubject: ohsMeetingsPermission.subject,
      teamOf: async (parentId) => {
        const input = await this.inputRepository.findOne({
          where: { id: parentId, deleted: false },
          relations: ['meeting'],
        });
        return input?.meeting?.teamId ?? null;
      },
      title: async (parentId) => {
        const input = await this.inputRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        return input?.input?.slice(0, 80) ?? null;
      },
      link: async (parentId) => {
        const input = await this.inputRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        return input ? `/plan/ohs-meetings/${input.meetingId}` : '/plan/ohs-meetings';
      },
      assertMutable: async (parentId) => {
        const input = await this.inputRepository.findOne({
          where: { id: parentId, deleted: false },
          relations: ['meeting'],
        });
        if (
          !input?.meeting ||
          input.meeting.status === OhsMeetingStatus.MINUTES_APPROVED
        ) {
          throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_006'));
        }
      },
    });
  }

  accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private async timeZoneFor(meeting: OhsMeeting): Promise<string> {
    if (meeting.siteId) {
      return this.sitesService.timeZoneOf(meeting.siteId);
    }
    return DEFAULT_TIME_ZONE;
  }

  private async assertTeamAccess(
    user: UserRequest,
    teamId: number,
    action: string,
  ): Promise<void> {
    const team = await this.teamService.findById(teamId);
    if (!team || team.deleted) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_010'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      ohsMeetingsPermission.subject,
      [action],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_001'));
    }
  }

  private async loadMeetingOrThrow(
    id: string,
    user: UserRequest,
  ): Promise<OhsMeeting> {
    const row = await this.meetingRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_001'));
    }
    return row;
  }

  private assertEditable(meeting: OhsMeeting): void {
    if (meeting.status === OhsMeetingStatus.MINUTES_APPROVED) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_006'));
    }
  }

  private async signatureMap(
    meetingId: string,
    userIds: string[],
  ): Promise<Map<string, Signature>> {
    if (!userIds.length) {
      return new Map();
    }
    const rows = await this.signatureRepository.find({
      where: {
        recordType: RECORD_TYPE_OHS_MEETING,
        recordId: meetingId,
        meaning: SignatureMeaning.ATTENDED,
        signerId: In(userIds),
      },
    });
    return new Map(rows.map((s) => [s.signerId, s]));
  }

  private async mapDetail(
    meeting: OhsMeeting,
    includeChildren = true,
  ): Promise<OhsMeetingResponseDto> {
    const leader = meeting.leader
      ? {
          id: meeting.leader.id,
          fname: meeting.leader.fname,
          lname: meeting.leader.lname,
        }
      : undefined;
    let agendaItems: OhsMeetingAgendaItem[] = [];
    let attendees: OhsMeetingAttendee[] = [];
    let inputs: OhsMeetingInput[] = [];
    if (includeChildren) {
      agendaItems = await this.agendaRepository.find({
        where: { meetingId: meeting.id, deleted: false },
        order: { sortOrder: 'ASC' },
      });
      attendees = await this.attendeeRepository.find({
        where: { meetingId: meeting.id, deleted: false },
        relations: ['user'],
        order: { createdAt: 'ASC' },
      });
      inputs = await this.inputRepository.find({
        where: { meetingId: meeting.id, deleted: false },
        order: { createdAt: 'ASC' },
      });
    }
    const invited = attendees.filter((a) => a.invited);
    const attended = invited.filter((a) => a.attended);
    const sigMap = await this.signatureMap(
      meeting.id,
      attendees.map((a) => a.userId).filter((id): id is string => !!id),
    );
    const actionCounts = await this.actionCountsByInput(inputs.map((i) => i.id));
    const attendeeDtos: OhsMeetingAttendeeDto[] = attendees.map((a) => {
      const sig = a.userId ? sigMap.get(a.userId) : undefined;
      return {
        id: a.id,
        userId: a.userId ?? null,
        user: a.user
          ? { id: a.user.id, fname: a.user.fname, lname: a.user.lname }
          : undefined,
        externalName: a.externalName ?? null,
        invited: a.invited,
        attended: a.attended,
        attendanceMode: a.attendanceMode ?? null,
        signed: !!sig,
        signedAt: sig?.signedAt ?? null,
      };
    });
    const inputDtos: OhsMeetingInputDto[] = inputs.map((i) => ({
      id: i.id,
      raisedByUserId: i.raisedByUserId ?? null,
      raisedByName: i.anonymous ? null : i.raisedByName ?? null,
      anonymous: i.anonymous,
      isWorker: i.isWorker,
      input: i.input,
      response: i.response ?? null,
      respondedById: i.respondedById ?? null,
      hasAction: (actionCounts.get(i.id) ?? 0) > 0,
    }));
    const rate = attendanceRatePercent(invited.length, attended.length);
    return {
      id: meeting.id,
      title: meeting.title,
      year: meeting.year,
      meetingDate: meeting.meetingDate,
      location: meeting.location,
      siteId: meeting.siteId ?? null,
      teamId: meeting.teamId,
      format: meeting.format,
      leaderId: meeting.leaderId,
      leader,
      status: meeting.status,
      minutes: meeting.minutes ?? null,
      minutesFileId: meeting.minutesFileId ?? null,
      approvedById: meeting.approvedById ?? null,
      approvedAt: meeting.approvedAt ?? null,
      createdById: meeting.createdById,
      createdAt: meeting.createdAt,
      updatedAt: meeting.updatedAt,
      agendaItems: agendaItems.map((item) => ({
        id: item.id,
        sortOrder: item.sortOrder,
        topic: item.topic,
        presenter: item.presenter ?? null,
        minutesAllotted: item.minutesAllotted ?? null,
      })),
      attendees: attendeeDtos,
      inputs: inputDtos,
      attendanceRate: rate,
      invitedCount: invited.length,
      attendedCount: attended.length,
    };
  }

  private async actionCountsByInput(
    inputIds: string[],
  ): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    if (!inputIds.length) return map;
    const actions = await this.immediateActionRepository.find({
      where: { parentType: 'ohs_meeting_input', parentId: In(inputIds) },
    });
    for (const action of actions) {
      map.set(action.parentId, (map.get(action.parentId) ?? 0) + 1);
    }
    return map;
  }

  async findAll(
    user: UserRequest,
    pagination: PaginationDto,
    filter: OhsMeetingListQueryDto,
  ): Promise<OhsMeetingListResponseDto> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 20;
    const qb = this.meetingRepository
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.leader', 'leader')
      .where('m.deleted = :deleted', { deleted: false })
      .andWhere('m.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (filter.search?.trim()) {
      qb.andWhere('m.title LIKE :search', {
        search: `%${filter.search.trim()}%`,
      });
    }
    if (filter.status) {
      qb.andWhere('m.status = :status', { status: filter.status });
    }
    if (filter.teamId) {
      qb.andWhere('m.team_id = :teamId', { teamId: filter.teamId });
    }
    if (filter.year) {
      qb.andWhere('m.year = :year', { year: filter.year });
    }
    const total = await qb.getCount();
    const rows = await qb
      .orderBy('m.meetingDate', 'DESC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    const data = await Promise.all(rows.map((r) => this.mapDetail(r, false)));
    return {
      data,
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOne(id: string, user: UserRequest): Promise<OhsMeetingResponseDto> {
    const row = await this.meetingRepository.findOne({
      where: { id, deleted: false },
      relations: ['leader'],
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_001'));
    }
    return this.mapDetail(row);
  }

  async create(
    dto: CreateOhsMeetingDto,
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    await this.assertTeamAccess(user, dto.teamId, 'create');
    if (dto.siteId) {
      await this.sitesService.assertSiteLink(dto.siteId, null);
    }
    const leader = await this.userRepository.findOne({
      where: { id: dto.leaderId, deleted: false },
    });
    if (!leader?.isTopManagement) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_002'));
    }
    const tz = dto.siteId
      ? await this.sitesService.timeZoneOf(dto.siteId)
      : DEFAULT_TIME_ZONE;
    const year = meetingCalendarYear(dto.meetingDate, tz);
    const now = Date.now();
    const meeting = this.meetingRepository.create({
      id: uuidv4(),
      title: dto.title.trim(),
      year,
      meetingDate: dto.meetingDate,
      location: dto.location.trim(),
      siteId: dto.siteId ?? null,
      teamId: dto.teamId,
      format: dto.format,
      leaderId: dto.leaderId,
      status: OhsMeetingStatus.PLANNED,
      minutes: null,
      minutesFileId: null,
      approvedById: null,
      approvedAt: null,
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    await this.meetingRepository.save(meeting);
    const agendaRows = DEFAULT_AGENDA_TOPICS.map((topic, index) =>
      this.agendaRepository.create({
        id: uuidv4(),
        meetingId: meeting.id,
        sortOrder: index + 1,
        topic,
        presenter: null,
        minutesAllotted: null,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    await this.agendaRepository.save(agendaRows);
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_OHS_MEETING,
      meeting.id,
      user.id,
    );
    return this.findOne(meeting.id, user);
  }

  async update(
    id: string,
    dto: UpdateOhsMeetingDto,
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    this.assertEditable(meeting);
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    if (dto.siteId !== undefined && dto.siteId) {
      await this.sitesService.assertSiteLink(dto.siteId, null);
    }
    if (dto.leaderId) {
      const leader = await this.userRepository.findOne({
        where: { id: dto.leaderId, deleted: false },
      });
      if (!leader?.isTopManagement) {
        throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_002'));
      }
      meeting.leaderId = dto.leaderId;
    }
    if (dto.title !== undefined) meeting.title = dto.title.trim();
    if (dto.location !== undefined) meeting.location = dto.location.trim();
    if (dto.format !== undefined) meeting.format = dto.format;
    if (dto.minutes !== undefined) meeting.minutes = dto.minutes;
    if (dto.siteId !== undefined) meeting.siteId = dto.siteId ?? null;
    if (dto.meetingDate !== undefined) {
      meeting.meetingDate = dto.meetingDate;
      const tz = await this.timeZoneFor(meeting);
      meeting.year = meetingCalendarYear(dto.meetingDate, tz);
    }
    meeting.updatedAt = Date.now();
    await this.meetingRepository.save(meeting);
    return this.findOne(id, user);
  }

  async remove(id: string, user: UserRequest): Promise<{ id: string }> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    await this.assertTeamAccess(user, meeting.teamId, 'delete');
    meeting.deleted = true;
    meeting.updatedAt = Date.now();
    await this.meetingRepository.save(meeting);
    return { id };
  }

  async replaceAgenda(
    id: string,
    items: AgendaItemInputDto[],
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    this.assertEditable(meeting);
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    const existing = await this.agendaRepository.find({
      where: { meetingId: id, deleted: false },
    });
    const now = Date.now();
    for (const row of existing) {
      row.deleted = true;
      row.updatedAt = now;
    }
    await this.agendaRepository.save(existing);
    const created = items.map((item, index) =>
      this.agendaRepository.create({
        id: item.id ?? uuidv4(),
        meetingId: id,
        sortOrder: index + 1,
        topic: item.topic.trim(),
        presenter: item.presenter?.trim() ?? null,
        minutesAllotted: item.minutesAllotted ?? null,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    await this.agendaRepository.save(created);
    meeting.updatedAt = now;
    await this.meetingRepository.save(meeting);
    return this.findOne(id, user);
  }

  async bulkInvite(
    id: string,
    dto: BulkInviteAttendeesDto,
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    this.assertEditable(meeting);
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    let userIds: string[] = [];
    if (dto.mode === BulkInviteMode.ALL) {
      const users = await this.userRepository.find({
        where: { isActive: true, deleted: false },
        select: ['id'],
      });
      userIds = users.map((u) => u.id);
    } else if (dto.mode === BulkInviteMode.SITE) {
      if (!meeting.siteId) {
        throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_013'));
      }
      const users = await this.userRepository.find({
        where: {
          primarySiteId: meeting.siteId,
          isActive: true,
          deleted: false,
        },
        select: ['id'],
      });
      userIds = users.map((u) => u.id);
    } else {
      const teamIds = dto.teamIds ?? [];
      if (!teamIds.length) {
        return this.findOne(id, user);
      }
      const members = await this.teamMemberRepository.find({
        where: { teamId: In(teamIds) },
      });
      userIds = [...new Set(members.map((m) => m.userId))];
    }
    const existing = await this.attendeeRepository.find({
      where: { meetingId: id, deleted: false },
    });
    const existingUsers = new Set(
      existing.map((a) => a.userId).filter((uid): uid is string => !!uid),
    );
    const now = Date.now();
    const toAdd = userIds
      .filter((uid) => !existingUsers.has(uid))
      .map((uid) =>
        this.attendeeRepository.create({
          id: uuidv4(),
          meetingId: id,
          userId: uid,
          externalName: null,
          invited: true,
          attended: false,
          attendanceMode: null,
          createdAt: now,
          updatedAt: now,
          deleted: false,
        }),
      );
    if (toAdd.length) {
      await this.attendeeRepository.save(toAdd);
    }
    meeting.updatedAt = now;
    await this.meetingRepository.save(meeting);
    this.queuePublisher.publish(Events.NOTIFICATION, {
      subject: ohsMeetingsPermission.subject,
      entityId: id,
      method: 'inviteAttendees',
      userId: user.id,
    });
    return this.findOne(id, user);
  }

  async addExternalAttendee(
    id: string,
    dto: AddExternalAttendeeDto,
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    this.assertEditable(meeting);
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    const now = Date.now();
    await this.attendeeRepository.save(
      this.attendeeRepository.create({
        id: uuidv4(),
        meetingId: id,
        userId: null,
        externalName: dto.externalName.trim(),
        invited: true,
        attended: false,
        attendanceMode: null,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    meeting.updatedAt = now;
    await this.meetingRepository.save(meeting);
    return this.findOne(id, user);
  }

  async updateAttendee(
    meetingId: string,
    attendeeId: string,
    dto: UpdateAttendeeDto,
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(meetingId, user);
    if (
      meeting.status !== OhsMeetingStatus.PLANNED &&
      meeting.status !== OhsMeetingStatus.HELD
    ) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_015'));
    }
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    const attendee = await this.attendeeRepository.findOne({
      where: { id: attendeeId, meetingId, deleted: false },
    });
    if (!attendee) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_018'));
    }
    attendee.attended = dto.attended;
    attendee.attendanceMode = dto.attendanceMode ?? attendee.attendanceMode;
    attendee.updatedAt = Date.now();
    await this.attendeeRepository.save(attendee);
    meeting.updatedAt = Date.now();
    await this.meetingRepository.save(meeting);
    return this.findOne(meetingId, user);
  }

  async signIn(
    id: string,
    dto: OhsMeetingSignInDto,
    user: UserRequest,
    ip?: string,
    userAgent?: string,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.meetingRepository.findOne({
      where: { id, deleted: false },
    });
    if (!meeting) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_001'));
    }
    const attendee = await this.attendeeRepository.findOne({
      where: { meetingId: id, userId: user.id, deleted: false, invited: true },
    });
    if (!attendee) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_014'));
    }
    const version = `updated:${meeting.updatedAt}`;
    await this.signatureService.sign({
      recordType: RECORD_TYPE_OHS_MEETING,
      recordId: meeting.id,
      recordVersion: version,
      meaning: SignatureMeaning.ATTENDED,
      signerId: user.id,
      method: dto.method,
      typedName: dto.typedName,
      imageData: dto.imageData,
      ip,
      userAgent,
    });
    attendee.attended = true;
    attendee.attendanceMode = dto.attendanceMode ?? attendee.attendanceMode;
    attendee.updatedAt = Date.now();
    await this.attendeeRepository.save(attendee);
    meeting.updatedAt = Date.now();
    await this.meetingRepository.save(meeting);
    return this.findOne(id, user);
  }

  async createInput(
    id: string,
    dto: CreateOhsMeetingInputDto,
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    this.assertEditable(meeting);
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    const now = Date.now();
    await this.inputRepository.save(
      this.inputRepository.create({
        id: uuidv4(),
        meetingId: id,
        raisedByUserId: dto.anonymous ? null : dto.raisedByUserId ?? user.id,
        raisedByName: dto.anonymous ? null : dto.raisedByName?.trim() ?? null,
        anonymous: dto.anonymous ?? false,
        isWorker: dto.isWorker ?? true,
        input: dto.input.trim(),
        response: null,
        respondedById: null,
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    meeting.updatedAt = now;
    await this.meetingRepository.save(meeting);
    return this.findOne(id, user);
  }

  async updateInput(
    meetingId: string,
    inputId: string,
    dto: UpdateOhsMeetingInputDto,
    user: UserRequest,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(meetingId, user);
    this.assertEditable(meeting);
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    const input = await this.inputRepository.findOne({
      where: { id: inputId, meetingId, deleted: false },
    });
    if (!input) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_017'));
    }
    if (dto.response !== undefined) {
      input.response = dto.response?.trim() ?? null;
      input.respondedById = user.id;
    }
    input.updatedAt = Date.now();
    await this.inputRepository.save(input);
    meeting.updatedAt = Date.now();
    await this.meetingRepository.save(meeting);
    return this.findOne(meetingId, user);
  }

  async markHeld(id: string, user: UserRequest): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    this.assertEditable(meeting);
    await this.assertTeamAccess(user, meeting.teamId, 'update');
    const leader = await this.userRepository.findOne({
      where: { id: meeting.leaderId },
    });
    if (!leader?.isTopManagement) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_002'));
    }
    if (meeting.meetingDate > Date.now()) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_003'));
    }
    const attendees = await this.attendeeRepository.find({
      where: { meetingId: id, deleted: false, invited: true },
    });
    if (!attendees.some((a) => a.attended)) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_004'));
    }
    if (!meeting.minutes?.trim()) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_005'));
    }
    meeting.status = OhsMeetingStatus.HELD;
    meeting.updatedAt = Date.now();
    await this.meetingRepository.save(meeting);
    return this.findOne(id, user);
  }

  private async assertInputsAnswered(meetingId: string): Promise<void> {
    const inputs = await this.inputRepository.find({
      where: { meetingId, deleted: false },
    });
    const counts = await this.actionCountsByInput(inputs.map((i) => i.id));
    for (const input of inputs) {
      const hasResponse = !!input.response?.trim();
      const hasAction = (counts.get(input.id) ?? 0) > 0;
      if (!hasResponse && !hasAction) {
        throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_007'));
      }
    }
  }

  async approveMinutes(
    id: string,
    dto: ApproveOhsMeetingMinutesDto,
    user: UserRequest,
    ip?: string,
    userAgent?: string,
  ): Promise<OhsMeetingResponseDto> {
    const meeting = await this.loadMeetingOrThrow(id, user);
    if (meeting.status !== OhsMeetingStatus.HELD) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_009'));
    }
    const access = await this.permissionService.hasPermissions(
      user,
      ohsMeetingsPermission.subject,
      ['approve'],
    );
    if (!access.hasPermission || !access.teamIds.includes(meeting.teamId)) {
      throw new NotFoundException(ohsMeetingHttpError('OHS_MEETING_001'));
    }
    const approver = await this.userRepository.findOne({
      where: { id: user.id },
    });
    if (!approver?.isTopManagement) {
      throw new BadRequestException(ohsMeetingHttpError('OHS_MEETING_008'));
    }
    await this.assertInputsAnswered(id);
    const detail = await this.mapDetail(meeting);
    const pdfBuffer = await this.exportService.pdf(
      ohsMeetingMinutesTemplate,
      {
        title: meeting.title,
        meetingDateLabel: formatTorontoDateTime(meeting.meetingDate, 'en'),
        location: meeting.location,
        attendanceRate:
          detail.attendanceRate != null
            ? `${detail.attendanceRate.toFixed(2)}%`
            : '—',
        attendedSummary: `${detail.attendedCount ?? 0} / ${detail.invitedCount ?? 0}`,
        minutes: meeting.minutes ?? '',
        agendaRows: (detail.agendaItems ?? []).map((row) => ({
          topic: row.topic,
          presenter: row.presenter ?? '',
          minutes:
            row.minutesAllotted != null ? String(row.minutesAllotted) : '',
        })),
        inputRows: (detail.inputs ?? []).map((row) => ({
          raisedBy: row.anonymous
            ? 'Anonymous'
            : row.raisedByName ?? row.raisedByUserId ?? '',
          input: row.input,
          response: row.response ?? '',
          actions: row.hasAction ? 'Yes' : '',
        })),
      },
      {
        locale: 'en',
        timeZone: DEFAULT_TIME_ZONE,
        generatedBy: `${approver.fname ?? ''} ${approver.lname ?? ''}`.trim() || user.id,
      },
    );
    const savedFile = await this.localFileService.saveBytes(
      `ohs-meeting-${meeting.year}-${meeting.id}.pdf`,
      pdfBuffer,
      'application/pdf',
    );
    await this.signatureService.sign({
      recordType: RECORD_TYPE_OHS_MEETING,
      recordId: meeting.id,
      recordVersion: `updated:${meeting.updatedAt}`,
      meaning: SignatureMeaning.APPROVED,
      signerId: user.id,
      method: dto.method,
      typedName: dto.typedName,
      imageData: dto.imageData,
      content: { minutes: meeting.minutes ?? '' },
      ip,
      userAgent,
    });
    meeting.status = OhsMeetingStatus.MINUTES_APPROVED;
    meeting.minutesFileId = savedFile.fileId;
    meeting.approvedById = user.id;
    meeting.approvedAt = Date.now();
    meeting.updatedAt = Date.now();
    await this.meetingRepository.save(meeting);
    await this.evidenceLinkService.applyRules(
      EVIDENCE_RECORD_OHS_MEETING,
      meeting.id,
      user.id,
    );
    return this.findOne(id, user);
  }

  async annualStatus(
    user: UserRequest,
    asOf: number = Date.now(),
  ): Promise<OhsMeetingAnnualStatusResponseDto> {
    const rows = await this.meetingRepository.find({
      where: {
        deleted: false,
        teamId: In(this.accessibleTeamIds(user)),
      },
      select: ['id', 'meetingDate', 'siteId', 'status', 'teamId', 'deleted'],
    });
    const built = buildAnnualStatus(rows, asOf);
    return built;
  }

  private notificationResult(
    route: string,
    recipients: NotificationRecipient[],
  ): NotificationInfoResponse {
    return { skip: recipients.length === 0, route, recipients };
  }

  private recipientsFor(
    users: User[],
    message: string,
    actorId?: string,
  ): NotificationRecipient[] {
    return users
      .filter((u) => u.id !== actorId && u.isActive && !u.deleted)
      .map((user) => ({ user, message }));
  }

  async getNotificationInfo(
    data: NotificationInfoParam,
  ): Promise<NotificationInfoResponse> {
    const none = (): NotificationInfoResponse =>
      this.notificationResult('', []);
    try {
      if (data.subject !== ohsMeetingsPermission.subject) {
        return none();
      }
      const row = await this.meetingRepository.findOne({
        where: { id: String(data.entityId), deleted: false },
        relations: ['team', 'team.members', 'team.members.user'],
      });
      if (!row) {
        return none();
      }
      if (data.method === 'inviteAttendees') {
        const attendees = await this.attendeeRepository.find({
          where: { meetingId: row.id, deleted: false, invited: true },
          relations: ['user'],
        });
        const users = attendees
          .map((a) => a.user)
          .filter((u): u is User => !!u);
        const when = formatTorontoDateTime(row.meetingDate, 'en');
        const message = `You are invited to the annual OH&S meeting on ${when} at ${row.location}`;
        return this.notificationResult(
          row.id,
          this.recipientsFor(users, message, data.userId),
        );
      }
      return none();
    } catch (error) {
      this.logger.error(
        `getNotificationInfo failed: ${(error as Error).message}`,
      );
      return none();
    }
  }
}