import { BadRequestException } from '@nestjs/common';
import { mkdtemp, readdir, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { LocalFileService } from './local-file.service';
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
    service = new ImmediateActionCommonService(
      immediateActionRepository as any,
      { save: jest.fn() } as any,
      { save: jest.fn(), delete: jest.fn() } as any,
      { deleteFile: jest.fn() } as any,
    );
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

describe('ImmediateActionCommonService evidence upload (AC-3)', () => {
  it('refuses executable renamed photo.jpg without writing storage or files row', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'ia-evidence-upload-'));
    const fileRows: unknown[] = [];
    const fileRepo = {
      save: jest.fn(async (row) => {
        fileRows.push(row);
        return { id: 'file-id', ...row };
      }),
      findOne: jest.fn(),
    };
    const localFiles = new LocalFileService(
      { get: (key: string) => (key === 'FILE_STORAGE_DIR' ? dir : undefined) } as never,
      fileRepo as never,
    );

    const service = new ImmediateActionCommonService(
      {
        findOne: jest.fn(async () => ({ id: 'action-1' })),
      } as never,
      { create: jest.fn(), save: jest.fn() } as never,
      { create: jest.fn(), save: jest.fn() } as never,
      localFiles,
    );

    try {
      await expect(
        service.createImmediateActionEvidence(
          'action-1',
          { id: 'user-1' },
          {
            originalname: 'photo.jpg',
            mimetype: 'image/jpeg',
            buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00]),
          },
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(fileRows).toHaveLength(0);
      const stored = await readdir(dir);
      expect(stored).toHaveLength(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});