import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ActionService } from './action.service';
import { ActionParentRegistry } from './action-parent.registry';
import {
  ImmediateActionStatus,
  ActionPriority,
} from '../immediate-action.entity';

describe('ActionService (AC-2, AC-5, AC-6)', () => {
  const registry = new ActionParentRegistry();
  let actionRepo: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    find: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let permissionService: { hasPermissions: jest.Mock };
  let signatureService: { sign: jest.Mock };
  let dataSource: { transaction: jest.Mock };
  let service: ActionService;

  const teamT1 = 7;

  beforeAll(() => {
    registry.register({
      type: 'test_parent',
      permissionSubject: 'test_subject',
      teamOf: async (id) => (id === 'missing' ? null : teamT1),
      title: async () => 'Test parent',
      link: () => '/test/parent',
    });
  });

  beforeEach(() => {
    actionRepo = {
      create: jest.fn((row) => ({ id: 'new-action', ...row })),
      save: jest.fn(async (row) => row),
      findOne: jest.fn(),
      find: jest.fn(async () => []),
      createQueryBuilder: jest.fn(),
    };
    permissionService = {
      hasPermissions: jest.fn().mockResolvedValue({ hasPermission: true, teamIds: [teamT1] }),
    };
    signatureService = { sign: jest.fn(async () => ({ id: 'sig-1' })) };
    dataSource = {
      transaction: jest.fn(async (cb: (manager: { save: jest.Mock }) => unknown) =>
        cb({ save: actionRepo.save }),
      ),
    };
    service = new ActionService(
      actionRepo as any,
      { create: jest.fn(), save: jest.fn() } as any,
      registry,
      permissionService as any,
      signatureService as any,
      dataSource as any,
    );
  });

  const userOnTeam = { id: 'u1', teamIds: [teamT1] };
  const userOffTeam = { id: 'u2', teamIds: [99] };

  it('creates for registered parent with team access (AC-2)', async () => {
    const result = await service.createAction(
      {
        parentType: 'test_parent',
        parentId: 'p1',
        description: 'Do it',
        assigneeUserId: 'owner',
        verifierUserId: 'verifier',
      },
      userOnTeam,
    );
    expect(result.id).toBe('new-action');
    expect(actionRepo.save).toHaveBeenCalled();
  });

  it('refuses unregistered parent type (AC-2)', async () => {
    await expect(
      service.createAction(
        {
          parentType: 'unknown',
          parentId: 'p1',
          description: 'x',
          assigneeUserId: 'a',
          verifierUserId: 'v',
        },
        userOnTeam,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('not-found when teamOf is null (AC-2)', async () => {
    await expect(
      service.createAction(
        {
          parentType: 'test_parent',
          parentId: 'missing',
          description: 'x',
          assigneeUserId: 'a',
          verifierUserId: 'v',
        },
        userOnTeam,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('not-found without team permission (AC-2)', async () => {
    await expect(
      service.createAction(
        {
          parentType: 'test_parent',
          parentId: 'p1',
          description: 'x',
          assigneeUserId: 'a',
          verifierUserId: 'v',
        },
        userOffTeam,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('refuses verifier same as owner (AC-5)', async () => {
    await expect(
      service.createAction(
        {
          parentType: 'test_parent',
          parentId: 'p1',
          description: 'x',
          assigneeUserId: 'same',
          verifierUserId: 'same',
        },
        userOnTeam,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('legacy: non-owner with update may verify when no verifier (AC-6)', async () => {
    actionRepo.findOne.mockResolvedValue({
      id: 'a1',
      status: ImmediateActionStatus.READY_FOR_VERIFICATION,
      parentType: 'test_parent',
      parentId: 'p1',
      verifierId: null,
      assignedTo: { id: 'owner' },
      verifier: null,
    });
    await service.verifyAction(
      'a1',
      ImmediateActionStatus.VERIFIED,
      { id: 'other', teamIds: [teamT1] },
      'Saw guard installed on press 4, photo attached',
      undefined,
      {
        checkAccess: async () => true,
      },
    );
    expect(actionRepo.save).toHaveBeenCalled();
    expect(signatureService.sign).toHaveBeenCalledWith(
      expect.objectContaining({
        recordType: 'immediate_action',
        recordId: 'a1',
        meaning: 'verified',
        method: 'click',
        content: expect.objectContaining({
          verificationNote: 'Saw guard installed on press 4, photo attached',
        }),
      }),
      expect.anything(),
    );
  });

  it('legacy: owner cannot verify without verifier (AC-6)', async () => {
    actionRepo.findOne.mockResolvedValue({
      id: 'a1',
      status: ImmediateActionStatus.READY_FOR_VERIFICATION,
      parentType: 'test_parent',
      parentId: 'p1',
      verifierId: null,
      assignedTo: { id: 'owner' },
      verifier: null,
    });
    await expect(
      service.verifyAction(
        'a1',
        ImmediateActionStatus.VERIFIED,
        { id: 'owner', teamIds: [teamT1] },
        'Saw guard installed on press 4, photo attached',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});