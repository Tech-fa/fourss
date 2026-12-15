import { BadRequestException } from '@nestjs/common';
import { ActionChangeRequestService } from './action-change-request.service';
import { ActionParentRegistry } from './action-parent.registry';
import {
  ActionChangeRequestStatus,
  ActionChangeRequestType,
} from './action-change-request.entity';
import { ImmediateActionStatus } from '../immediate-action.entity';
import { ActionChangeRequestTypeDto } from './dtos';

describe('ActionChangeRequestService', () => {
  const ownerId = 'owner-o';
  const verifierId = 'verifier-v';
  const creatorId = 'creator-c';
  const parentId = 'parent-1';
  const teamId = 3;
  const actionId = 'action-1';

  let changeRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    createQueryBuilder: jest.Mock;
    manager: { connection: { createQueryRunner: jest.Mock } };
  };
  let actionRepo: { findOne: jest.Mock };
  let userRepo: { findOne: jest.Mock };
  let actionService: { applyApprovedChangeRequest: jest.Mock };
  let permissionService: {
    usersWithAccess: jest.Mock;
    hasPermissions: jest.Mock;
  };
  let registry: ActionParentRegistry;
  let service: ActionChangeRequestService;

  const openAction = {
    id: actionId,
    parentType: 'test_parent',
    parentId,
    status: ImmediateActionStatus.OPEN,
    dueDate: 1_700_000_000_000,
    assignedTo: { id: ownerId },
    verifierId,
    verifier: { id: verifierId },
    createdBy: { id: creatorId },
  };

  beforeAll(() => {
    registry = new ActionParentRegistry();
    registry.register({
      type: 'test_parent',
      permissionSubject: 'test_subject',
      teamOf: async () => teamId,
      title: async () => 'Parent',
      link: () => '/test',
      maxDueDate: async () => 1_800_000_000_000,
    });
  });

  beforeEach(() => {
    const queryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        findOne: jest.fn(),
        save: jest.fn(),
      },
    };
    changeRepo = {
      findOne: jest.fn(),
      create: jest.fn((row) => ({ id: 'cr-1', ...row })),
      save: jest.fn(async (row) => row),
      find: jest.fn(async () => []),
      createQueryBuilder: jest.fn(),
      manager: {
        connection: {
          createQueryRunner: jest.fn(() => queryRunner),
        },
      },
    };
    actionRepo = { findOne: jest.fn(async () => openAction) };
    userRepo = {
      findOne: jest.fn(async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        fname: 'New',
        lname: 'Owner',
        email: 'n@example.com',
        deleted: false,
        isActive: true,
      })),
    };
    actionService = { applyApprovedChangeRequest: jest.fn().mockResolvedValue(undefined) };
    permissionService = {
      usersWithAccess: jest.fn().mockResolvedValue([{ id: 'new-owner-n' }]),
      hasPermissions: jest.fn().mockResolvedValue({ hasPermission: true, teamIds: [teamId] }),
    };
    service = new ActionChangeRequestService(
      changeRepo as any,
      actionRepo as any,
      userRepo as any,
      actionService as any,
      registry,
      permissionService as any,
    );
  });

  const owner = { id: ownerId, teamIds: [teamId] };
  const verifier = { id: verifierId, teamIds: [teamId] };
  const stranger = { id: 'stranger', teamIds: [teamId] };

  const futureDueDate = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const validDueDto = {
    type: ActionChangeRequestTypeDto.DUE_DATE,
    proposedDueDate: futureDueDate,
    reason: 'Need more time to finish work',
  };

  it('refuses non-owner (AC-2)', async () => {
    await expect(
      service.create(actionId, validDueDto, stranger),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_001' } });
  });

  it('refuses short reason (AC-2)', async () => {
    await expect(
      service.create(actionId, { ...validDueDto, reason: 'short' }, owner),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_002' } });
  });

  it('refuses due date before today Toronto (AC-2)', async () => {
    await expect(
      service.create(
        actionId,
        { ...validDueDto, proposedDueDate: 1 },
        owner,
      ),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_003' } });
  });

  it('refuses due date after maxDueDate (AC-2)', async () => {
    await expect(
      service.create(
        actionId,
        { ...validDueDto, proposedDueDate: 1_900_000_000_000 },
        owner,
      ),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_004' } });
  });

  it('refuses owner equal to verifier (AC-2)', async () => {
    await expect(
      service.create(
        actionId,
        {
          type: ActionChangeRequestTypeDto.OWNER,
          proposedOwnerId: verifierId,
          reason: 'Handing to verifier should fail',
        },
        owner,
      ),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_005' } });
  });

  it('refuses duplicate pending due-date request (AC-2)', async () => {
    changeRepo.findOne.mockResolvedValueOnce({ id: 'pending' });
    await expect(service.create(actionId, validDueDto, owner)).rejects.toMatchObject({
      response: { key: 'ACTION_CR_006' },
    });
  });

  it('refuses verified action (AC-2)', async () => {
    actionRepo.findOne.mockResolvedValueOnce({
      ...openAction,
      status: ImmediateActionStatus.VERIFIED,
    });
    await expect(service.create(actionId, validDueDto, owner)).rejects.toMatchObject({
      response: { key: 'ACTION_CR_007' },
    });
  });

  it('stores valid due-date request (AC-2)', async () => {
    changeRepo.findOne.mockResolvedValue(null);
    const result = await service.create(actionId, validDueDto, owner);
    expect(result.id).toBe('cr-1');
    expect(changeRepo.save).toHaveBeenCalled();
  });

  it('refuses owner deciding (AC-3)', async () => {
    const qr = changeRepo.manager.connection.createQueryRunner();
    qr.manager.findOne.mockResolvedValue({
      id: 'cr-1',
      status: ActionChangeRequestStatus.PENDING,
      requestedById: ownerId,
      type: ActionChangeRequestType.DUE_DATE,
      proposedDueDate: validDueDto.proposedDueDate,
      actionId,
      action: openAction,
    });
    await expect(
      service.decide('cr-1', { decision: 'approved' }, owner),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_008' } });
  });

  it('refuses requester deciding as creator-decider (AC-3)', async () => {
    const legacyAction = {
      ...openAction,
      assignedTo: { id: 'other-owner' },
      verifierId: null,
      verifier: null,
    };
    const qr = changeRepo.manager.connection.createQueryRunner();
    qr.manager.findOne.mockResolvedValue({
      id: 'cr-1',
      status: ActionChangeRequestStatus.PENDING,
      requestedById: creatorId,
      type: ActionChangeRequestType.DUE_DATE,
      proposedDueDate: validDueDto.proposedDueDate,
      actionId,
      action: legacyAction,
    });
    await expect(
      service.decide('cr-1', { decision: 'approved' }, { id: creatorId, teamIds: [teamId] }),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_009' } });
  });

  it('refuses third party deciding (AC-3)', async () => {
    const qr = changeRepo.manager.connection.createQueryRunner();
    qr.manager.findOne.mockResolvedValue({
      id: 'cr-1',
      status: ActionChangeRequestStatus.PENDING,
      requestedById: ownerId,
      type: ActionChangeRequestType.DUE_DATE,
      proposedDueDate: validDueDto.proposedDueDate,
      actionId,
      action: openAction,
    });
    await expect(
      service.decide('cr-1', { decision: 'approved' }, stranger),
    ).rejects.toMatchObject({ response: { key: 'ACTION_CR_008' } });
  });

  it('approves due-date and applies action (AC-3)', async () => {
    const qr = changeRepo.manager.connection.createQueryRunner();
    qr.manager.findOne.mockResolvedValue({
      id: 'cr-1',
      status: ActionChangeRequestStatus.PENDING,
      requestedById: ownerId,
      type: ActionChangeRequestType.DUE_DATE,
      proposedDueDate: validDueDto.proposedDueDate,
      actionId,
      action: openAction,
    });
    await service.decide(
      'cr-1',
      { decision: 'approved', note: 'Looks reasonable' },
      verifier,
    );
    expect(actionService.applyApprovedChangeRequest).toHaveBeenCalledWith(
      actionId,
      { dueDate: validDueDto.proposedDueDate },
      qr.manager,
    );
    expect(qr.manager.save).toHaveBeenCalled();
  });

  it('rejected request does not apply action (AC-3)', async () => {
    const qr = changeRepo.manager.connection.createQueryRunner();
    qr.manager.findOne.mockResolvedValue({
      id: 'cr-1',
      status: ActionChangeRequestStatus.PENDING,
      requestedById: ownerId,
      type: ActionChangeRequestType.DUE_DATE,
      proposedDueDate: validDueDto.proposedDueDate,
      actionId,
      action: openAction,
    });
    await service.decide('cr-1', { decision: 'rejected' }, verifier);
    expect(actionService.applyApprovedChangeRequest).not.toHaveBeenCalled();
  });

  it('legacy creator decides when no verifier (AC-4)', async () => {
    const legacyAction = {
      ...openAction,
      verifierId: null,
      verifier: null,
    };
    const qr = changeRepo.manager.connection.createQueryRunner();
    qr.manager.findOne.mockResolvedValue({
      id: 'cr-2',
      status: ActionChangeRequestStatus.PENDING,
      requestedById: ownerId,
      type: ActionChangeRequestType.OWNER,
      proposedOwnerId: 'new-owner-n',
      actionId,
      action: legacyAction,
    });
    await service.decide('cr-2', { decision: 'approved' }, { id: creatorId, teamIds: [teamId] });
    expect(actionService.applyApprovedChangeRequest).toHaveBeenCalledWith(
      actionId,
      { assigneeUserId: 'new-owner-n' },
      qr.manager,
    );
  });

  it('notifies decider on create (AC-2)', async () => {
    changeRepo.findOne.mockResolvedValue({
      id: 'cr-1',
      actionId,
      requestedById: ownerId,
      action: openAction,
      requestedBy: { id: ownerId },
    });
    userRepo.findOne.mockResolvedValue({ id: verifierId, email: 'v@x.com' });
    const info = await service.getNotificationInfo({
      entityId: 'cr-1',
      subject: 'action_change_requests',
      method: 'createChangeRequest',
      userId: ownerId,
      clientId: 'c1',
    });
    expect(info.skip).toBe(false);
    expect(info.recipients.length).toBeGreaterThan(0);
  });
});