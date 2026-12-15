import { BadRequestException } from '@nestjs/common';
import { ImmediateActionCommonService } from './immediate-action-common.service';
import {
  ImmediateAction,
  ImmediateActionStatus,
} from './immediate-action.entity';
import { RiskStatus } from '../risk/entities/risk.entity';

describe('ImmediateActionCommonService risk parent (AC-9)', () => {
  let service: ImmediateActionCommonService;
  let immediateActionRepository: {
    findOne: jest.Mock;
    save: jest.Mock;
    create: jest.Mock;
  };

  const riskConfig = {
    repository: { findOne: jest.fn() },
    relationField: 'risk' as const,
    entityName: 'Risk',
    parentRelations: ['riskAssessment', 'riskAssessment.team'],
    getOrgUnitId: (risk: { riskAssessment?: { teamId: number } }) =>
      String(risk.riskAssessment?.teamId ?? ''),
    assertMutable: (risk: { status?: string }) => {
      if (risk.status === RiskStatus.MONITORED) {
        throw new BadRequestException('monitored');
      }
    },
  };

  beforeEach(() => {
    immediateActionRepository = {
      findOne: jest.fn(),
      save: jest.fn(async (a) => a),
      create: jest.fn((a) => ({ id: 'action-1', ...a })),
    };
    const signatureService = { sign: jest.fn(async () => ({ id: 'sig-1' })) };
    const dataSource = {
      transaction: jest.fn(async (cb: (manager: { save: jest.Mock }) => unknown) =>
        cb({ save: jest.fn(async (row) => row) }),
      ),
    };
    service = new ImmediateActionCommonService(
      immediateActionRepository as any,
      { save: jest.fn() } as any,
      { save: jest.fn(), delete: jest.fn() } as any,
      { deleteFile: jest.fn() } as any,
      signatureService as any,
      dataSource as any,
    );
    (service as any).__signatureService = signatureService;
    (service as any).__dataSource = dataSource;
  });

  const actionForStatusFlow = (
    status: ImmediateActionStatus,
    overrides: Partial<ImmediateAction> = {},
  ) => ({
    id: 'action-1',
    description: 'Fix guard',
    status,
    assignedTo: { id: 'assignee', email: 'a@example.com', fname: 'A', lname: 'B' },
    createdBy: { id: 'creator', email: 'c@example.com', fname: 'C', lname: 'D' },
    risk: {
      id: 'risk-1',
      status: RiskStatus.OPEN,
      riskAssessment: { teamId: 1 },
    },
    ...overrides,
  });

  it('notifies assignee on create via buildImmediateActionNotificationInfo', () => {
    const action = actionForStatusFlow(ImmediateActionStatus.OPEN);
    const info = service.buildImmediateActionNotificationInfo({
      method: 'createRiskImmediateAction',
      action: action as ImmediateAction,
      route: 'ra-1/risks/risk-1',
    });
    expect(info.skip).toBe(false);
    expect(info.recipients).toHaveLength(1);
    expect(info.recipients[0].user.id).toBe('assignee');
  });

  it('notifies creator when assignee submits ready for verification', () => {
    const action = actionForStatusFlow(
      ImmediateActionStatus.READY_FOR_VERIFICATION,
    );
    const info = service.buildImmediateActionNotificationInfo({
      method: 'updateRiskImmediateActionStatus',
      action: action as ImmediateAction,
      route: 'ra-1/risks/risk-1',
    });
    expect(info.recipients.some((r) => r.user.id === 'creator')).toBe(true);
  });

  it('writes a verified signature with content hash (AC-5)', async () => {
    const action = actionForStatusFlow(
      ImmediateActionStatus.READY_FOR_VERIFICATION,
      { updatedAt: 1_600_000_000_000, createdAt: 1_500_000_000_000 },
    );
    immediateActionRepository.findOne.mockResolvedValue(action);
    await service.updateImmediateAction(
      'action-1',
      { status: ImmediateActionStatus.VERIFIED },
      { id: 'verifier-1' },
      riskConfig as any,
    );
    const signatureService = (service as any).__signatureService as {
      sign: jest.Mock;
    };
    expect(signatureService.sign).toHaveBeenCalledWith(
      expect.objectContaining({
        recordType: 'immediate_action',
        recordId: 'action-1',
        recordVersion: 'updated:1600000000000',
        meaning: 'verified',
        method: 'click',
        content: expect.objectContaining({
          description: 'Fix guard',
          ownerId: 'assignee',
        }),
      }),
      expect.anything(),
    );
  });

  it('blocks updates on monitored risks', async () => {
    immediateActionRepository.findOne.mockResolvedValue(
      actionForStatusFlow(ImmediateActionStatus.OPEN, {
        risk: {
          id: 'risk-1',
          status: RiskStatus.MONITORED,
          riskAssessment: { teamId: 1 },
        },
      }),
    );
    await expect(
      service.updateImmediateAction(
        'action-1',
        { description: 'nope' },
        { id: 'creator' },
        riskConfig as any,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});