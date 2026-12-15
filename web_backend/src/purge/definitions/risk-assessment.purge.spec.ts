import { ImmediateAction } from '../../common/immediate-action.entity';
import { ImmediateActionComment } from '../../common/immediate-action-comment.entity';
import { ImmediateActionEvidence } from '../../common/evidence.entity';
import { HazardRiskAssessmentLink } from '../../hazard/entities/hazard-risk-assessment-link.entity';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import { Risk } from '../../risk/entities/risk.entity';
import { Rpn } from '../../risk/entities/rpn.entity';
import { RiskAssessmentPurgeDefinition } from './risk-assessment.purge';

describe('RiskAssessmentPurgeDefinition (AC-7)', () => {
  const assessmentId = 'ra-1';
  const riskIds = ['r1', 'r2'];
  const rpnIds = ['p1', 'p2', 'p3'];

  it('deletes children and rolls back when a child delete fails', async () => {
    const def = new RiskAssessmentPurgeDefinition({} as never);
    const deleted: string[] = [];
    const manager = {
      find: jest.fn(async (entity, opts) => {
        if (entity === RiskAssessment) {
          return [{ id: assessmentId, name: 'RA', deleted: true }];
        }
        if (entity === Risk) {
          return riskIds.map((id, index) => ({
            id,
            riskAssessmentId: assessmentId,
            initialRpnId: rpnIds[index],
            residualRpnId: rpnIds[index + 1] ?? null,
          }));
        }
        if (entity === ImmediateAction) {
          return [{ id: 'a1', riskId: riskIds[0] }];
        }
        if (entity === ImmediateActionEvidence) {
          return [{ id: 'e1', filename: 'file-key', immediateAction: { id: 'a1' } }];
        }
        return [];
      }),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn(async () => [{ id: 'e1', filename: 'file-key' }]),
        delete: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        execute: jest.fn(async () => {
          deleted.push('evidence');
          throw new Error('rollback-test');
        }),
      })),
      update: jest.fn(async () => {
        deleted.push('risks-null-rpn');
      }),
      delete: jest.fn(async (entity) => {
        deleted.push(String(entity));
      }),
    };

    await expect(
      def.purgeOneAssessment(assessmentId, manager as never, []),
    ).rejects.toThrow('rollback-test');

    expect(deleted).toEqual(['evidence']);
    expect(manager.delete).not.toHaveBeenCalledWith(
      RiskAssessment,
      expect.anything(),
    );
  });

  it('purges assessment graph and returns evidence files', async () => {
    const def = new RiskAssessmentPurgeDefinition({} as never);
    const files: string[] = [];
    const manager = {
      find: jest.fn(async (entity, opts) => {
        if (entity === RiskAssessment) {
          return [{ id: assessmentId, name: 'RA', deleted: true }];
        }
        if (entity === Risk) {
          return [{ id: 'r1', riskAssessmentId: assessmentId, initialRpnId: 'p1', residualRpnId: null }];
        }
        if (entity === ImmediateAction) {
          return [{ id: 'a1', riskId: 'r1' }];
        }
        return [];
      }),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn(async () => [{ id: 'e1', filename: 'evidence.bin' }]),
        delete: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        execute: jest.fn(async () => undefined),
      })),
      update: jest.fn(async () => undefined),
      delete: jest.fn(async () => undefined),
    };

    await def.purgeOneAssessment(assessmentId, manager as never, files);
    expect(files).toEqual(['evidence.bin']);
    expect(manager.delete).toHaveBeenCalledWith(RiskAssessment, { id: assessmentId });
    expect(manager.delete).toHaveBeenCalledWith(HazardRiskAssessmentLink, {
      riskAssessmentId: assessmentId,
    });
    expect(manager.delete).toHaveBeenCalledWith(Rpn, { id: expect.anything() });
  });
});