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
import {
  WorkerConcern,
  WorkerConcernKind,
  WorkerConcernStatus,
} from './entities/worker-concern.entity';
import { WorkerConcernFile } from './entities/worker-concern-file.entity';
import { WorkerConcernSettings } from './entities/worker-concern-settings.entity';
import {
  CreateWorkerConcernDto,
  CreateWorkerConcernResultDto,
  TrackWorkerConcernDto,
  TrackWorkerConcernResultDto,
  UpdateWorkerConcernDto,
  WorkerConcernDetailDto,
  WorkerConcernListQueryDto,
  WorkerConcernListResponseDto,
  WorkerConcernMyListResponseDto,
  WorkerConcernResponseDto,
  WorkerConcernSettingsDto,
  WorkerConcernSettingsResponseDto,
  WorkerConcernStatusCountsDto,
  WorkerConcernStatusDto,
  WorkerConcernSummaryDto,
} from './dtos';
import { UserRequest } from '../permissions/dto';
import { concernHttpError } from './worker-concerns.errors';
import {
  generateTrackingCode,
  hashTrackingCode,
} from './tracking-code';
import { RequestContextService } from '../history/request-context.service';
import { SitesService } from '../sites/sites.service';
import { PermissionService } from '../permissions/permission.service';
import {
  workerConcernSettingsPermission,
  workerConcernsPermission,
} from '../permissions/permissions';
import { TeamService } from '../teams/team.service';
import { LocalFileService } from '../common/local-file.service';
import { File } from '../common/file.entity';
import { PaginationDto } from '../common/pagination';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import { QueuePublisher } from '../queue/queue.publisher';
import { Events } from '../queue/queue-constants';
import { NotificationInfo } from '../notification/notification-handler/notification.interface';
import {
  NotificationInfoParam,
  NotificationInfoResponse,
  NotificationRecipient,
} from '../notification/notification-handler/dto';
import { User } from '../user/user.entity';
import { CacheService } from '../cache/cache.service';

const SETTINGS_ROW_ID = 'default';

@Injectable()
export class WorkerConcernsService implements NotificationInfo, OnModuleInit {
  private readonly logger = new Logger(WorkerConcernsService.name);

  constructor(
    @InjectRepository(WorkerConcern)
    private readonly concernRepository: Repository<WorkerConcern>,
    @InjectRepository(WorkerConcernFile)
    private readonly concernFileRepository: Repository<WorkerConcernFile>,
    @InjectRepository(WorkerConcernSettings)
    private readonly settingsRepository: Repository<WorkerConcernSettings>,
    @InjectRepository(File)
    private readonly fileRepository: Repository<File>,
    private readonly requestContext: RequestContextService,
    private readonly sitesService: SitesService,
    private readonly permissionService: PermissionService,
    private readonly teamService: TeamService,
    private readonly localFileService: LocalFileService,
    private readonly actionParentRegistry: ActionParentRegistry,
    private readonly queuePublisher: QueuePublisher,
    private readonly cacheService: CacheService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.actionParentRegistry.register({
      type: 'worker_concern',
      permissionSubject: workerConcernsPermission.subject,
      teamOf: async (parentId) => {
        const row = await this.concernRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        return row?.teamId ?? null;
      },
      title: async (parentId) => {
        const row = await this.concernRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        return row?.title ?? null;
      },
      link: (_parentId, _actionId) => `/do/concerns/${_parentId}`,
      assertMutable: async (parentId) => {
        const row = await this.concernRepository.findOne({
          where: { id: parentId, deleted: false },
        });
        if (!row || row.status === WorkerConcernStatus.CLOSED) {
          throw new BadRequestException(concernHttpError('CONCERN_002'));
        }
      },
    });
  }

  private now = () => Date.now();
  private newId = () => uuidv4();

  accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private async assertConcernAccess(
    user: UserRequest,
    teamId: number,
    action: string,
  ): Promise<void> {
    const access = await this.permissionService.hasPermissions(
      user,
      workerConcernsPermission.subject,
      [action],
    );
    if (!access.hasPermission || !access.teamIds.includes(teamId)) {
      throw new NotFoundException(concernHttpError('CONCERN_001'));
    }
  }

  private async nextReference(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `C-${year}-`;
    const last = await this.concernRepository
      .createQueryBuilder('c')
      .where('c.reference LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('c.reference', 'DESC')
      .getOne();
    let seq = 1;
    if (last?.reference?.startsWith(prefix)) {
      const tail = parseInt(last.reference.slice(prefix.length), 10);
      if (!Number.isNaN(tail)) {
        seq = tail + 1;
      }
    }
    return `${prefix}${String(seq).padStart(4, '0')}`;
  }

  async getHandlingTeamId(): Promise<number> {
    const settings = await this.settingsRepository.findOne({
      where: { id: SETTINGS_ROW_ID },
    });
    if (settings) {
      return settings.handlingTeamId;
    }
    const teams = await this.teamService.findAllTeams();
    const ordered = [...teams].sort((a, b) => a.id - b.id);
    for (const team of ordered) {
      const handlers = await this.permissionService.usersWithAccess(
        [team.id],
        { id: '', username: '', teamIds: [] },
        workerConcernsPermission.subject,
        false,
        undefined,
        [{ subject: workerConcernsPermission.subject, action: 'update' }],
      );
      if (handlers.length > 0) {
        return team.id;
      }
    }
    throw new BadRequestException(concernHttpError('CONCERN_007'));
  }

  private async notifyHandlers(
    concernId: string,
    method: string,
    actorId: string | undefined,
    clientId?: string,
  ): Promise<void> {
    this.queuePublisher.publish(Events.NOTIFICATION, {
      subject: workerConcernsPermission.subject,
      actions: ['update'],
      method,
      entityId: concernId,
      userId: actorId,
      clientId,
    });
  }

  async create(
    dto: CreateWorkerConcernDto,
    user: UserRequest,
    uploadedPhotos?: Array<{
      buffer: Buffer;
      originalname?: string;
      mimetype?: string;
    }>,
  ): Promise<CreateWorkerConcernResultDto> {
    if (
      dto.kind !== WorkerConcernKind.SUGGESTION &&
      dto.kind !== WorkerConcernKind.CONCERN
    ) {
      throw new BadRequestException(concernHttpError('CONCERN_012'));
    }

    if (dto.siteId || dto.siteAreaId) {
      try {
        await this.sitesService.assertSiteLink(dto.siteId, dto.siteAreaId);
      } catch {
        throw new BadRequestException(concernHttpError('CONCERN_008'));
      }
    }

    const teamId = await this.getHandlingTeamId();
    const now = this.now();
    const id = this.newId();
    const reference = await this.nextReference();
    let trackingCode: string | undefined;
    let trackingCodeHash: string | null = null;

    if (dto.anonymous) {
      this.requestContext.setHistoryActorSuppressed(true);
      trackingCode = generateTrackingCode();
      trackingCodeHash = hashTrackingCode(trackingCode);
    }

    const concern = this.concernRepository.create({
      id,
      reference,
      kind: dto.kind,
      title: dto.title.trim(),
      description: dto.description.trim(),
      siteId: dto.siteId ?? null,
      siteAreaId: dto.siteAreaId ?? null,
      anonymous: dto.anonymous,
      submittedById: dto.anonymous ? null : user.id,
      trackingCodeHash,
      status: WorkerConcernStatus.SUBMITTED,
      teamId,
      assigneeId: null,
      response: null,
      respondedAt: null,
      respondedById: null,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });

    await this.concernRepository.save(concern);

    const fileIds: string[] = [...(dto.fileIds ?? [])];
    if (uploadedPhotos?.length) {
      for (const file of uploadedPhotos) {
        const saved = await this.localFileService.saveBytes(
          file.originalname || 'photo.jpg',
          file.buffer,
          file.mimetype || 'image/jpeg',
        );
        fileIds.push(saved.fileId);
      }
    }
    if (fileIds.length) {
      const files = await this.fileRepository.find({
        where: { id: In(fileIds) },
      });
      if (files.length !== fileIds.length) {
        throw new BadRequestException(concernHttpError('CONCERN_009'));
      }
      await this.concernFileRepository.save(
        fileIds.map((fileId) =>
          this.concernFileRepository.create({
            id: this.newId(),
            workerConcernId: id,
            fileId,
          }),
        ),
      );
    }

    if (dto.anonymous) {
      this.logger.log(`Worker concern created ${reference} (anonymous)`);
    } else {
      this.logger.log(
        `Worker concern created ${reference} for user ${user.id}`,
      );
    }

    await this.notifyHandlers(
      id,
      'createWorkerConcern',
      dto.anonymous ? undefined : user.id,
      user.clientId,
    );

    const result: CreateWorkerConcernResultDto = { id, reference };
    if (trackingCode) {
      result.trackingCode = trackingCode;
    }
    return result;
  }

  async listMy(user: UserRequest): Promise<WorkerConcernMyListResponseDto> {
    const rows = await this.concernRepository.find({
      where: {
        deleted: false,
        anonymous: false,
        submittedById: user.id,
      },
      order: { createdAt: 'DESC' },
      relations: ['submittedBy'],
    });
    return {
      data: rows.map((r) => this.toSummary(r, false)),
    };
  }

  async track(
    dto: TrackWorkerConcernDto,
    user: UserRequest,
  ): Promise<TrackWorkerConcernResultDto> {
    const key = `worker_concern_track:${user.id}`;
    const raw = await this.cacheService.getData(key);
    const count = raw ? parseInt(raw, 10) : 0;
    if (count >= 10) {
      throw new BadRequestException(concernHttpError('CONCERN_006'));
    }
    await this.cacheService.setData(key, String(count + 1), 3600);

    const hash = hashTrackingCode(dto.code);
    const row = await this.concernRepository.findOne({
      where: { trackingCodeHash: hash, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(concernHttpError('CONCERN_005'));
    }
    return {
      status: row.status,
      response: row.response,
    };
  }

  async listForHandlers(
    user: UserRequest,
    pagination: PaginationDto,
    filter: WorkerConcernListQueryDto,
  ): Promise<WorkerConcernListResponseDto> {
    const page = Number(pagination.page) || 1;
    const perPage = Number(pagination.perPage) || 10;
    const teamIds = this.accessibleTeamIds(user);

    const qb = this.concernRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.submittedBy', 'submittedBy')
      .where('c.deleted = :deleted', { deleted: false })
      .andWhere('c.team_id IN (:...teamIds)', { teamIds });

    if (filter.kind) {
      qb.andWhere('c.kind = :kind', { kind: filter.kind });
    }
    if (filter.status) {
      qb.andWhere('c.status = :status', { status: filter.status });
    }
    if (filter.siteId) {
      qb.andWhere('c.site_id = :siteId', { siteId: filter.siteId });
    }
    if (filter.fromDate != null) {
      qb.andWhere('c.created_at >= :fromDate', { fromDate: filter.fromDate });
    }
    if (filter.toDate != null) {
      qb.andWhere('c.created_at <= :toDate', { toDate: filter.toDate });
    }
    if (filter.team != null) {
      qb.andWhere('c.team_id = :filterTeam', { filterTeam: filter.team });
    }

    const countQb = qb.clone();
    const total = await countQb.getCount();

    const rows = await qb
      .orderBy('c.createdAt', 'DESC')
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();

    const statusCounts = await this.statusCountsForTeams(teamIds, filter);

    return {
      data: rows.map((r) => this.toSummary(r, true)),
      currentPage: page,
      perPage,
      totalCount: total,
      statusCounts,
    };
  }

  private async statusCountsForTeams(
    teamIds: number[],
    filter: WorkerConcernListQueryDto,
  ): Promise<WorkerConcernStatusCountsDto> {
    const qb = this.concernRepository
      .createQueryBuilder('c')
      .select('c.status', 'status')
      .addSelect('COUNT(*)', 'cnt')
      .where('c.deleted = :deleted', { deleted: false })
      .andWhere('c.team_id IN (:...teamIds)', { teamIds })
      .groupBy('c.status');
    if (filter.kind) {
      qb.andWhere('c.kind = :kind', { kind: filter.kind });
    }
    if (filter.siteId) {
      qb.andWhere('c.site_id = :siteId', { siteId: filter.siteId });
    }
    if (filter.fromDate != null) {
      qb.andWhere('c.created_at >= :fromDate', { fromDate: filter.fromDate });
    }
    if (filter.toDate != null) {
      qb.andWhere('c.created_at <= :toDate', { toDate: filter.toDate });
    }
  if (filter.team != null) {
      qb.andWhere('c.team_id = :filterTeam', { filterTeam: filter.team });
    }
    const raw = await qb.getRawMany<{ status: WorkerConcernStatus; cnt: string }>();
    const base: WorkerConcernStatusCountsDto = {
      submitted: 0,
      under_review: 0,
      responded: 0,
      closed: 0,
    };
    for (const row of raw) {
      if (row.status in base) {
        base[row.status as keyof WorkerConcernStatusCountsDto] = Number(row.cnt);
      }
    }
    return base;
  }

  async getDetail(id: string, user: UserRequest): Promise<WorkerConcernDetailDto> {
    const row = await this.concernRepository.findOne({
      where: { id, deleted: false },
      relations: [
        'submittedBy',
        'assignee',
        'respondedBy',
        'files',
        'files.file',
      ],
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(concernHttpError('CONCERN_001'));
    }
    return this.toDetail(row, true);
  }

  async updateConcern(
    id: string,
    dto: UpdateWorkerConcernDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.concernRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(concernHttpError('CONCERN_001'));
    }
    await this.assertConcernAccess(user, row.teamId, 'update');

    if (dto.siteId !== undefined || dto.siteAreaId !== undefined) {
      const siteId = dto.siteId !== undefined ? dto.siteId : row.siteId;
      const siteAreaId =
        dto.siteAreaId !== undefined ? dto.siteAreaId : row.siteAreaId;
      try {
        await this.sitesService.assertSiteLink(siteId, siteAreaId);
      } catch {
        throw new BadRequestException(concernHttpError('CONCERN_008'));
      }
      row.siteId = siteId;
      row.siteAreaId = siteAreaId;
    }
    if (dto.assigneeId !== undefined) {
      row.assigneeId = dto.assigneeId;
    }
    row.updatedAt = this.now();
    await this.concernRepository.save(row);
    return { id };
  }

  async setStatus(
    id: string,
    dto: WorkerConcernStatusDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.concernRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(concernHttpError('CONCERN_001'));
    }
    await this.assertConcernAccess(user, row.teamId, 'update');

    const next = dto.status;
    const allowed: Record<WorkerConcernStatus, WorkerConcernStatus[]> = {
      [WorkerConcernStatus.SUBMITTED]: [WorkerConcernStatus.UNDER_REVIEW],
      [WorkerConcernStatus.UNDER_REVIEW]: [WorkerConcernStatus.RESPONDED],
      [WorkerConcernStatus.RESPONDED]: [WorkerConcernStatus.CLOSED],
      [WorkerConcernStatus.CLOSED]: [],
    };
    if (!allowed[row.status]?.includes(next)) {
      throw new BadRequestException(concernHttpError('CONCERN_002'));
    }
    if (next === WorkerConcernStatus.CLOSED) {
      if (row.status !== WorkerConcernStatus.RESPONDED || !row.response?.trim()) {
        throw new BadRequestException(concernHttpError('CONCERN_004'));
      }
    }
    if (next === WorkerConcernStatus.RESPONDED && !row.response?.trim()) {
      throw new BadRequestException(concernHttpError('CONCERN_003'));
    }

    row.status = next;
    row.updatedAt = this.now();
    await this.concernRepository.save(row);
    return { id };
  }

  async setResponse(
    id: string,
    dto: WorkerConcernResponseDto,
    user: UserRequest,
  ): Promise<{ id: string }> {
    const row = await this.concernRepository.findOne({
      where: { id, deleted: false },
      relations: ['submittedBy'],
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(concernHttpError('CONCERN_001'));
    }
    await this.assertConcernAccess(user, row.teamId, 'update');

    const text = dto.response.trim();
    if (!text) {
      throw new BadRequestException(concernHttpError('CONCERN_003'));
    }
    row.response = text;
    row.respondedAt = this.now();
    row.respondedById = user.id;
    if (
      row.status === WorkerConcernStatus.SUBMITTED ||
      row.status === WorkerConcernStatus.UNDER_REVIEW
    ) {
      row.status = WorkerConcernStatus.RESPONDED;
    }
    row.updatedAt = this.now();
    await this.concernRepository.save(row);

    if (!row.anonymous && row.submittedById) {
      await this.notifyHandlers(
        id,
        'respondWorkerConcern',
        user.id,
        user.clientId,
      );
    }
    return { id };
  }

  async deleteConcern(id: string, user: UserRequest): Promise<{ id: string }> {
    const row = await this.concernRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row || !this.accessibleTeamIds(user).includes(row.teamId)) {
      throw new NotFoundException(concernHttpError('CONCERN_001'));
    }
    await this.assertConcernAccess(user, row.teamId, 'delete');
    row.deleted = true;
    row.updatedAt = this.now();
    await this.concernRepository.save(row);
    return { id };
  }

  async getSettings(user: UserRequest): Promise<WorkerConcernSettingsResponseDto> {
    const access = await this.permissionService.hasPermissions(
      user,
      workerConcernSettingsPermission.subject,
      ['read'],
    );
    if (!access.hasPermission) {
      throw new NotFoundException(concernHttpError('CONCERN_011'));
    }
    const settings = await this.settingsRepository.findOne({
      where: { id: SETTINGS_ROW_ID },
    });
    if (settings) {
      return { handlingTeamId: settings.handlingTeamId };
    }
    return { handlingTeamId: await this.getHandlingTeamId() };
  }

  async updateSettings(
    dto: WorkerConcernSettingsDto,
    user: UserRequest,
  ): Promise<WorkerConcernSettingsResponseDto> {
    const access = await this.permissionService.hasPermissions(
      user,
      workerConcernSettingsPermission.subject,
      ['update'],
    );
    if (!access.hasPermission) {
      throw new NotFoundException(concernHttpError('CONCERN_011'));
    }
    const team = await this.teamService.findById(dto.handlingTeamId);
    if (!team) {
      throw new BadRequestException(concernHttpError('CONCERN_007'));
    }
    let settings = await this.settingsRepository.findOne({
      where: { id: SETTINGS_ROW_ID },
    });
    const now = this.now();
    if (!settings) {
      settings = this.settingsRepository.create({
        id: SETTINGS_ROW_ID,
        handlingTeamId: dto.handlingTeamId,
        updatedAt: now,
      });
    } else {
      settings.handlingTeamId = dto.handlingTeamId;
      settings.updatedAt = now;
    }
    await this.settingsRepository.save(settings);
    return { handlingTeamId: settings.handlingTeamId };
  }

  private toSummary(
    row: WorkerConcern,
    forHandler: boolean,
  ): WorkerConcernSummaryDto {
    const summary: WorkerConcernSummaryDto = {
      id: row.id,
      reference: row.reference,
      kind: row.kind,
      title: row.title,
      status: row.status,
      anonymous: row.anonymous,
      siteId: row.siteId,
      siteAreaId: row.siteAreaId,
      teamId: row.teamId,
      assigneeId: row.assigneeId,
      createdAt: row.createdAt,
      respondedAt: row.respondedAt,
    };
    if (!row.anonymous && row.submittedBy) {
      summary.submittedBy = {
        id: row.submittedBy.id,
        fname: row.submittedBy.fname,
        lname: row.submittedBy.lname,
      };
    }
    return summary;
  }

  private async fileMeta(
    fileId: string,
  ): Promise<{ url?: string; name?: string }> {
    const row = await this.fileRepository.findOne({ where: { id: fileId } });
    if (!row) {
      return {};
    }
    return {
      name: row.fileName,
      url: await this.localFileService.getSignedUrlForDownload(row.fileUrl),
    };
  }

  private async toDetail(
    row: WorkerConcern,
    forHandler: boolean,
  ): Promise<WorkerConcernDetailDto> {
    const files = await Promise.all(
      (row.files ?? []).map(async (link) => {
        const meta = await this.fileMeta(link.fileId);
        return {
          id: link.id,
          fileId: link.fileId,
          ...meta,
        };
      }),
    );
    const summary = this.toSummary(row, forHandler);
    return {
      ...summary,
      description: row.description,
      response: row.response,
      assignee: row.assignee
        ? {
            id: row.assignee.id,
            fname: row.assignee.fname,
            lname: row.assignee.lname,
          }
        : null,
      respondedBy: row.respondedBy
        ? {
            id: row.respondedBy.id,
            fname: row.respondedBy.fname,
            lname: row.respondedBy.lname,
          }
        : null,
      files,
    };
  }

  private recipientsFor(
    users: Array<User | null | undefined>,
    message: string,
    actorId?: string,
  ): NotificationRecipient[] {
    const seen = new Set<string>();
    const recipients: NotificationRecipient[] = [];
    for (const person of users) {
      if (
        !person?.id ||
        !person.email ||
        (actorId && person.id === actorId) ||
        seen.has(person.id)
      ) {
        continue;
      }
      seen.add(person.id);
      recipients.push({ user: person, message });
    }
    return recipients;
  }

  private notificationResult(
    route: string,
    recipients: NotificationRecipient[],
  ): NotificationInfoResponse {
    return { skip: recipients.length === 0, route, recipients };
  }

  async getNotificationInfo(
    data: NotificationInfoParam,
  ): Promise<NotificationInfoResponse> {
    const none = (): NotificationInfoResponse =>
      this.notificationResult('', []);
    try {
      const { entityId, subject, method, userId } = data;
      if (subject === workerConcernSettingsPermission.subject) {
        return none();
      }
      if (subject !== workerConcernsPermission.subject) {
        return none();
      }
      const row = await this.concernRepository.findOne({
        where: { id: String(entityId), deleted: false },
        relations: ['submittedBy'],
      });
      if (!row) {
        return none();
      }
      if (method === 'respondWorkerConcern') {
        if (row.anonymous || !row.submittedBy) {
          return none();
        }
        return this.notificationResult(
          row.id,
          this.recipientsFor(
            [row.submittedBy],
            'responded to your suggestion or concern',
            userId,
          ),
        );
      }
      if (method === 'createWorkerConcern') {
        const handlers = await this.permissionService.usersWithAccess(
          [row.teamId],
          { id: userId ?? '', username: '', teamIds: [] },
          workerConcernsPermission.subject,
          false,
          undefined,
          [{ subject: workerConcernsPermission.subject, action: 'update' }],
        );
        return this.notificationResult(
          row.id,
          this.recipientsFor(
            handlers,
            'received a new worker suggestion or concern',
            userId,
          ),
        );
      }
      const handlers = await this.permissionService.usersWithAccess(
        [row.teamId],
        { id: userId ?? '', username: '', teamIds: [] },
        workerConcernsPermission.subject,
        false,
        undefined,
        [{ subject: workerConcernsPermission.subject, action: 'update' }],
      );
      return this.notificationResult(
        row.id,
        this.recipientsFor(handlers, 'updated a worker suggestion or concern', userId),
      );
    } catch (error) {
      this.logger.error(
        `Error in getNotificationInfo: ${(error as Error).message}`,
      );
      return none();
    }
  }
}