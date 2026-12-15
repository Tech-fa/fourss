import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ActionParentRegistry } from '../common/actions/action-parent.registry';
import {
  workerConcernSettingsPermission,
  workerConcernsPermission,
} from '../permissions/permissions';
import {
  WorkerConcernKind,
  WorkerConcernStatus,
} from './entities/worker-concern.entity';
import {
  generateTrackingCode,
  hashTrackingCode,
} from './tracking-code';
import { WorkerConcernsService } from './worker-concerns.service';

describe('WorkerConcernsService', () => {
  const submitter = {
    id: 'user-submitter',
    email: 'submitter@example.com',
    fname: 'Sam',
    lname: 'Worker',
    teamIds: [1],
    clientId: 'client-1',
  } as any;
  const handler = {
    id: 'user-handler',
    email: 'handler@example.com',
    teamIds: [1],
    clientId: 'client-2',
  } as any;

  function build() {
    const savedConcerns: any[] = [];
    const concernRepository = {
      create: jest.fn((row) => ({ ...row })),
      save: jest.fn(async (row) => {
        const idx = savedConcerns.findIndex((r) => r.id === row.id);
        if (idx >= 0) savedConcerns[idx] = row;
        else savedConcerns.push(row);
        return row;
      }),
      find: jest.fn(async (opts) => {
        const w = opts?.where ?? {};
        return savedConcerns.filter((r) => {
          if (r.deleted) return false;
          if (w.anonymous !== undefined && r.anonymous !== w.anonymous) {
            return false;
          }
          if (w.submittedById !== undefined && r.submittedById !== w.submittedById) {
            return false;
          }
          return true;
        });
      }),
      findOne: jest.fn(async (opts) => {
        const w = opts?.where ?? {};
        return (
          savedConcerns.find((r) => {
            if (r.deleted && w.deleted !== false) return false;
            if (w.deleted === false && r.deleted) return false;
            if (w.id && r.id !== w.id) return false;
            if (w.trackingCodeHash && r.trackingCodeHash !== w.trackingCodeHash) {
              return false;
            }
            if (w.submittedById && r.submittedById !== w.submittedById) {
              return false;
            }
            return true;
          }) ?? null
        );
      }),
      createQueryBuilder: jest.fn(() => {
        const refQb = {
          where: jest.fn(() => refQb),
          orderBy: jest.fn(() => refQb),
          getOne: jest.fn(async () => null),
        };
        return refQb;
      }),
    };
    const concernFileRepository = {
      create: jest.fn((row) => row),
      save: jest.fn(async (rows) => rows),
    };
    const settingsRepository = {
      findOne: jest.fn(async () => ({ id: 'default', handlingTeamId: 1 })),
      create: jest.fn((row) => row),
      save: jest.fn(async (row) => row),
    };
    const fileRepository = {
      find: jest.fn(async (opts: any) => {
        const ids = opts?.where?.id ?? [];
        const list = Array.isArray(ids) ? ids : [ids];
        return list.map((fid: string) => ({ id: fid, fileName: 'photo.jpg' }));
      }),
      findOne: jest.fn(),
    };
    const requestContext = {
      setHistoryActorSuppressed: jest.fn(),
    };
    const sitesService = {
      assertSiteLink: jest.fn(),
    };
    const permissionService = {
      hasPermissions: jest.fn(async (_user, subject) => {
        if (subject === workerConcernSettingsPermission.subject) {
          return { hasPermission: true, teamIds: [1] };
        }
        return { hasPermission: true, teamIds: [1] };
      }),
      usersWithAccess: jest.fn(async () => [
        { id: 'handler-1', email: 'h@example.com', fname: 'H', lname: '1' },
      ]),
    };
    const teamService = {
      findAllTeams: jest.fn(async () => [{ id: 1 }]),
      findById: jest.fn(async () => ({ id: 1 })),
    };
    const localFileService = {
      saveBytes: jest.fn(async () => ({
        fileId: 'file-photo',
        name: 'photo.jpg',
        url: 'http://localhost/files/x',
      })),
      getSignedUrlForDownload: jest.fn(async () => 'http://localhost/files/x'),
    };
    const actionParentRegistry = new ActionParentRegistry();
    const queuePublisher = { publish: jest.fn() };
    const cacheService = {
      getData: jest.fn(async () => null),
      setData: jest.fn(async () => undefined),
    };

    const service = new WorkerConcernsService(
      concernRepository as any,
      concernFileRepository as any,
      settingsRepository as any,
      fileRepository as any,
      requestContext as any,
      sitesService as any,
      permissionService as any,
      teamService as any,
      localFileService as any,
      actionParentRegistry,
      queuePublisher as any,
      cacheService as any,
    );
    return {
      service,
      concernRepository,
      settingsRepository,
      fileRepository,
      sitesService,
      savedConcerns,
      requestContext,
      queuePublisher,
      localFileService,
      actionParentRegistry,
      permissionService,
      cacheService,
    };
  }

  it('stores anonymous submission without submitter identity (AC-2)', async () => {
    const {
      service,
      savedConcerns,
      requestContext,
      queuePublisher,
      localFileService,
    } = build();
    const logSpy = jest.spyOn((service as any).logger, 'log');

    const result = await service.create(
      {
        kind: WorkerConcernKind.CONCERN,
        title: 'Lighting',
        description: 'Dock is dark',
        anonymous: true,
      },
      submitter,
      [{ buffer: Buffer.from([1, 2, 3]), originalname: 'dock.jpg' }],
    );

    expect(result.trackingCode).toHaveLength(12);
    const row = savedConcerns[0];
    expect(row.submittedById).toBeNull();
    expect(row.trackingCodeHash).toBe(hashTrackingCode(result.trackingCode!));
    expect(row.trackingCodeHash).not.toContain(submitter.id);
    expect(requestContext.setHistoryActorSuppressed).toHaveBeenCalledWith(true);
    expect(localFileService.saveBytes).toHaveBeenCalled();
    expect(logSpy.mock.calls.join(' ')).not.toContain(submitter.id);
    expect(logSpy.mock.calls.join(' ')).not.toContain(submitter.email);

    const notifyPayload = queuePublisher.publish.mock.calls[0][1];
    expect(notifyPayload.userId).toBeUndefined();

    const notification = await service.getNotificationInfo({
      subject: workerConcernsPermission.subject,
      method: 'createWorkerConcern',
      entityId: row.id,
      userId: undefined,
    } as any);
    const payload = JSON.stringify(notification);
    expect(payload).not.toContain(submitter.id);
    expect(payload).not.toContain(submitter.email);
    expect(payload).not.toContain(submitter.fname);
  });

  it('tracks only the matching code and excludes anonymous from my list (AC-3)', async () => {
    const { service, savedConcerns } = build();
    const code = generateTrackingCode();
    savedConcerns.push({
      id: 'anon-1',
      reference: 'C-2026-0001',
      kind: WorkerConcernKind.CONCERN,
      title: 'A',
      description: 'B',
      anonymous: true,
      submittedById: null,
      trackingCodeHash: hashTrackingCode(code),
      status: WorkerConcernStatus.RESPONDED,
      response: 'Fixed lights',
      teamId: 1,
      deleted: false,
    });
    savedConcerns.push({
      id: 'anon-2',
      reference: 'C-2026-0002',
      kind: WorkerConcernKind.CONCERN,
      title: 'Other',
      description: 'X',
      anonymous: true,
      submittedById: null,
      trackingCodeHash: hashTrackingCode(generateTrackingCode()),
      status: WorkerConcernStatus.SUBMITTED,
      response: null,
      teamId: 1,
      deleted: false,
    });
    savedConcerns.push({
      id: 'named-1',
      reference: 'C-2026-0003',
      kind: WorkerConcernKind.SUGGESTION,
      title: 'Named',
      description: 'Y',
      anonymous: false,
      submittedById: submitter.id,
      trackingCodeHash: null,
      status: WorkerConcernStatus.SUBMITTED,
      teamId: 1,
      deleted: false,
      submittedBy: submitter,
    });

    const ok = await service.track({ code }, submitter);
    expect(ok.response).toBe('Fixed lights');
    await expect(
      service.track({ code: 'WRONGCODE12' }, submitter),
    ).rejects.toBeInstanceOf(NotFoundException);
    const otherCode = generateTrackingCode();
    await expect(
      service.track({ code: otherCode }, submitter),
    ).rejects.toBeInstanceOf(NotFoundException);

    const mine = await service.listMy(submitter);
    expect(mine.data).toHaveLength(1);
    expect(mine.data[0].id).toBe('named-1');
    expect(mine.data.every((r) => !r.anonymous)).toBe(true);
  });

  it('enforces status workflow and registers worker_concern parent (AC-4)', async () => {
    const { service, savedConcerns, actionParentRegistry, queuePublisher } =
      build();
    await service.onModuleInit();
    expect(actionParentRegistry.get('worker_concern')?.type).toBe('worker_concern');

    savedConcerns.push({
      id: 'wc-1',
      teamId: 1,
      status: WorkerConcernStatus.RESPONDED,
      response: 'We fixed it',
      anonymous: false,
      submittedById: submitter.id,
      deleted: false,
      submittedBy: submitter,
    });

    await expect(
      service.setStatus(
        'wc-1',
        { status: WorkerConcernStatus.CLOSED },
        handler,
      ),
    ).resolves.toEqual({ id: 'wc-1' });

    savedConcerns[0].status = WorkerConcernStatus.SUBMITTED;
    savedConcerns[0].response = null;
    await expect(
      service.setStatus(
        'wc-1',
        { status: WorkerConcernStatus.CLOSED },
        handler,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    savedConcerns[0].status = WorkerConcernStatus.SUBMITTED;
    await service.setStatus(
      'wc-1',
      { status: WorkerConcernStatus.UNDER_REVIEW },
      handler,
    );
    await service.setResponse('wc-1', { response: 'Thanks' }, handler);
    await service.setStatus(
      'wc-1',
      { status: WorkerConcernStatus.CLOSED },
      handler,
    );

    const respondPublish = queuePublisher.publish.mock.calls.find(
      (c) => c[1].method === 'respondWorkerConcern',
    );
    expect(respondPublish).toBeTruthy();
    const notify = await service.getNotificationInfo({
      subject: workerConcernsPermission.subject,
      method: 'respondWorkerConcern',
      entityId: 'wc-1',
      userId: handler.id,
    } as any);
    expect(notify.recipients).toHaveLength(1);
    expect(notify.recipients[0].user.id).toBe(submitter.id);
  });

  it('scopes handler list and detail by team (AC-5)', async () => {
    const { service, concernRepository, permissionService } = build();
    permissionService.hasPermissions.mockImplementation(
      async (user: { teamIds: number[] }) => ({
        hasPermission: true,
        teamIds: user.teamIds,
      }),
    );
    const qb = {
      leftJoinAndSelect: jest.fn(() => qb),
      where: jest.fn(() => qb),
      andWhere: jest.fn(() => qb),
      orderBy: jest.fn(() => qb),
      skip: jest.fn(() => qb),
      take: jest.fn(() => qb),
      clone: jest.fn(() => qb),
      select: jest.fn(() => qb),
      addSelect: jest.fn(() => qb),
      groupBy: jest.fn(() => qb),
      getCount: jest.fn(async () => 1),
      getMany: jest.fn(async () => [
        {
          id: 't1-only',
          teamId: 1,
          anonymous: false,
          kind: WorkerConcernKind.SUGGESTION,
          title: 'T',
          status: WorkerConcernStatus.SUBMITTED,
          createdAt: 1,
        },
      ]),
      getRawMany: jest.fn(async () => []),
    };
    concernRepository.createQueryBuilder.mockReturnValue(qb);
    concernRepository.findOne.mockImplementation(async (opts) => {
      if (opts?.where?.id === 't2-item') {
        return { id: 't2-item', teamId: 2, deleted: false, files: [] };
      }
      return null;
    });

    const list = await service.listForHandlers(
      { id: 'u', teamIds: [1] } as any,
      { page: 1, perPage: 10 },
      {},
    );
    expect(list.data.every((r) => r.teamId === 1)).toBe(true);
    const andWhere = qb.andWhere.mock.calls.find((c) =>
      String(c[0]).includes('team_id'),
    );
    expect(andWhere?.[1]?.teamIds).toEqual([1]);

    await expect(
      service.getDetail('t2-item', { id: 'u', teamIds: [1] } as any),
    ).rejects.toBeInstanceOf(NotFoundException);

    concernRepository.findOne.mockResolvedValue({
      id: 'both',
      teamId: 2,
      deleted: false,
      files: [],
    });
    const detail = await service.getDetail('both', {
      id: 'u',
      teamIds: [1, 2],
    } as any);
    expect(detail.id).toBe('both');
  });

  it('covers settings, updates, delete, filters, and action parent hooks', async () => {
    const {
      service,
      savedConcerns,
      settingsRepository,
      concernRepository,
      actionParentRegistry,
    } = build();
    await service.onModuleInit();
    savedConcerns.push({
      id: 'wc-del',
      teamId: 1,
      status: WorkerConcernStatus.UNDER_REVIEW,
      response: 'ok',
      anonymous: true,
      deleted: false,
      title: 'Dock',
      files: [],
    });

    const parent = actionParentRegistry.get('worker_concern')!;
    expect(await parent.teamOf('wc-del')).toBe(1);
    expect(await parent.title('wc-del')).toBe('Dock');
    expect(parent.link('wc-del', 'act-1')).toBe('/do/concerns/wc-del');
    await expect(parent.assertMutable('wc-del')).resolves.toBeUndefined();
    savedConcerns[0].status = WorkerConcernStatus.CLOSED;
    await expect(parent.assertMutable('wc-del')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    await service.updateConcern(
      'wc-del',
      { assigneeId: 'user-handler', siteId: null, siteAreaId: null },
      handler,
    );

    settingsRepository.findOne.mockResolvedValue(null);
    await service.getSettings(handler);
    await service.updateSettings({ handlingTeamId: 1 }, handler);

    const qb = {
      leftJoinAndSelect: jest.fn(() => qb),
      where: jest.fn(() => qb),
      andWhere: jest.fn(() => qb),
      orderBy: jest.fn(() => qb),
      skip: jest.fn(() => qb),
      take: jest.fn(() => qb),
      clone: jest.fn(() => qb),
      select: jest.fn(() => qb),
      addSelect: jest.fn(() => qb),
      groupBy: jest.fn(() => qb),
      getCount: jest.fn(async () => 0),
      getMany: jest.fn(async () => []),
      getRawMany: jest.fn(async () => [
        { status: WorkerConcernStatus.SUBMITTED, cnt: '2' },
      ]),
    };
    concernRepository.createQueryBuilder.mockReturnValue(qb);
    const listed = await service.listForHandlers(
      handler,
      { page: 1, perPage: 10 },
      {
        kind: WorkerConcernKind.SUGGESTION,
        status: WorkerConcernStatus.SUBMITTED,
        siteId: 'site-1',
        fromDate: 1,
        toDate: 9,
        team: 1,
      },
    );
    expect(listed.statusCounts.submitted).toBe(2);

    concernRepository.createQueryBuilder.mockImplementation(() => {
      const refQb = {
        where: jest.fn(() => refQb),
        orderBy: jest.fn(() => refQb),
        getOne: jest.fn(async () => null),
      };
      return refQb;
    });
    const named = await service.create(
      {
        kind: WorkerConcernKind.SUGGESTION,
        title: 'Idea',
        description: 'Try toolbox talks',
        anonymous: false,
      },
      submitter,
    );
    expect(named.trackingCode).toBeUndefined();
    expect(savedConcerns.some((r) => r.submittedById === submitter.id)).toBe(
      true,
    );

    const generic = await service.getNotificationInfo({
      subject: workerConcernsPermission.subject,
      method: 'updateWorkerConcern',
      entityId: 'wc-del',
      userId: handler.id,
    } as any);
    expect(generic.recipients.length).toBeGreaterThan(0);

    await service.deleteConcern('wc-del', handler);
    expect(savedConcerns.find((r) => r.id === 'wc-del')?.deleted).toBe(true);
  });

  it('rate-limits tracking attempts', async () => {
    const { service, cacheService } = build();
    cacheService.getData.mockResolvedValue('10');
    await expect(
      service.track({ code: 'ABCD2345EFGH' }, submitter),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects invalid kind, site, files, and permission failures', async () => {
    const {
      service,
      concernRepository,
      sitesService,
      fileRepository,
      permissionService,
      savedConcerns,
    } = build();
    await expect(
      service.create(
        { kind: 'invalid' as any, title: 'T', description: 'D', anonymous: false },
        submitter,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    concernRepository.createQueryBuilder.mockImplementation(() => {
      const refQb = {
        where: jest.fn(() => refQb),
        orderBy: jest.fn(() => refQb),
        getOne: jest.fn(async () => null),
      };
      return refQb;
    });
    sitesService.assertSiteLink.mockRejectedValue(new Error('bad site'));
    await expect(
      service.create(
        {
          kind: WorkerConcernKind.CONCERN,
          title: 'T',
          description: 'D',
          anonymous: false,
          siteId: 'bad',
        },
        submitter,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    fileRepository.find.mockResolvedValueOnce([]);
    await expect(
      service.create(
        {
          kind: WorkerConcernKind.CONCERN,
          title: 'T',
          description: 'D',
          anonymous: false,
          fileIds: ['missing'],
        },
        submitter,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    savedConcerns.push({
      id: 'no-access',
      teamId: 1,
      deleted: false,
      status: WorkerConcernStatus.SUBMITTED,
    });
    permissionService.hasPermissions.mockResolvedValueOnce({
      hasPermission: false,
      teamIds: [],
    });
    await expect(
      service.updateConcern('no-access', {}, handler),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns detail with file metadata', async () => {
    const { service, savedConcerns, fileRepository } = build();
    savedConcerns.push({
      id: 'with-file',
      teamId: 1,
      deleted: false,
      anonymous: false,
      kind: WorkerConcernKind.CONCERN,
      title: 'Photo',
      status: WorkerConcernStatus.SUBMITTED,
      files: [{ id: 'link-1', fileId: 'f-1', file: { fileName: 'a.jpg' } }],
    });
    fileRepository.findOne.mockResolvedValue({
      id: 'f-1',
      fileName: 'a.jpg',
      fileUrl: 'stored.jpg',
    });
    const detail = await service.getDetail('with-file', {
      id: 'u',
      teamIds: [1],
    } as any);
    expect(detail.files[0].name).toBe('a.jpg');
  });
});