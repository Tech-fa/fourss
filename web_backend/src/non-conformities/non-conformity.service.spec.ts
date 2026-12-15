import 'reflect-metadata';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NcCapaService } from './nc-capa.service';
import { NonConformity } from './entities/non-conformity.entity';
import { Investigation } from './entities/investigation.entity';
import { RootCauseAnalysis } from './entities/root-cause-analysis.entity';
import { NcCauseCategory } from './entities/nc-cause-category.entity';
import { NcParticipant } from './entities/nc-participant.entity';
import { NcRiskAssessmentReview } from './entities/nc-risk-assessment-review.entity';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { NonConformityEvidenceRegistration } from '../evidence/registrations/non-conformity.evidence-registration';
import { EVIDENCE_RECORD_NON_CONFORMITY } from '../evidence/evidence-record-types';
import { NCStatus } from './entities/non-conformity.entity';
import { nonConformityPermission } from '../permissions/permissions';
import { checkNcCloseRules } from './nc-close-rules';

const TRACK_KEY = 'changelog:track_changes';

function buildCapa(partial: {
  ncClauseRepository?: object;
  clauseRepository?: object;
  ncRiskReviewRepository?: object;
  riskAssessmentRepository?: object;
  ncParticipantRepository?: object;
  ncCauseCategoryRepository?: object;
  rcaFiveWhyStepRepository?: object;
  rcaCeCauseRepository?: object;
  sitesService?: object;
  permissionService?: object;
} = {}) {
  return new NcCapaService(
    partial.ncClauseRepository as any,
    partial.clauseRepository as any,
    partial.ncRiskReviewRepository as any,
    partial.riskAssessmentRepository as any,
    partial.ncParticipantRepository as any,
    partial.ncCauseCategoryRepository as any,
    partial.rcaFiveWhyStepRepository as any,
    partial.rcaCeCauseRepository as any,
    (partial.sitesService ?? { assertSiteLink: jest.fn() }) as any,
    (partial.permissionService ?? {
      hasPermissions: jest.fn(async () => ({ teamIds: [1] })),
    }) as any,
  );
}

describe('NcCapaService (WI-2030)', () => {
  describe('source and clauses (AC-2)', () => {
    it('refuses missing source with NON_CONFORMITY_086', () => {
      const capa = buildCapa();
      expect(() => capa.assertSourceValue(undefined)).toThrow(BadRequestException);
      try {
        capa.assertSourceValue(undefined);
      } catch (e: any) {
        expect(e.response.key).toBe('NON_CONFORMITY_086');
      }
    });

    it('refuses invalid source with NON_CONFORMITY_087', () => {
      const capa = buildCapa();
      try {
        capa.assertSourceValue('not_a_source');
      } catch (e: any) {
        expect(e.response.key).toBe('NON_CONFORMITY_087');
      }
    });

    it('forces internal_audit when findingId is set', () => {
      const capa = buildCapa();
      const nc = new NonConformity();
      const source = capa.assertSourceValue('inspection', 'finding-1');
      capa.applySourceFields(nc, {
        source,
        findingId: 'finding-1',
      });
      expect(nc.source).toBe('internal_audit');
      expect(nc.sourceRecordType).toBe('audit_finding');
      expect(nc.sourceRecordId).toBe('finding-1');
    });

    it('replaces clauses and refuses unknown clause id', async () => {
      const ncClauseRepository = {
        manager: {
          delete: jest.fn(),
          save: jest.fn(async (rows: unknown[]) => rows),
        },
        create: jest.fn((row) => row),
      };
      const clauseRepository = {
        find: jest.fn(async () => [{ id: 'c1' }]),
      };
      const capa = buildCapa({ ncClauseRepository, clauseRepository });
      await expect(
        capa.replaceNcClauses('nc1', ['c1', 'c-missing'], 'u1'),
      ).rejects.toMatchObject({
        response: { key: 'NON_CONFORMITY_088' },
      });
      await capa.replaceNcClauses('nc1', ['c1'], 'u1');
      expect(ncClauseRepository.manager.delete).toHaveBeenCalled();
    });

    it('refuses site area not on site', async () => {
      const sitesService = {
        assertSiteLink: jest.fn(async () => {
          throw new BadRequestException({ key: 'NON_CONFORMITY_089' });
        }),
      };
      const capa = buildCapa({ sitesService });
      const nc = new NonConformity();
      await expect(
        capa.applySiteFields(nc, 'site-1', 'area-wrong'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('risk assessment reviews (AC-4)', () => {
    it('refuses assessment outside user teams', async () => {
      const permissionService = {
        hasPermissions: jest.fn(async () => ({ teamIds: [1] })),
      };
      const riskAssessmentRepository = {
        findOne: jest.fn(async () => ({ id: 'ra1', teamId: 2, deleted: false })),
      };
      const capa = buildCapa({ permissionService, riskAssessmentRepository });
      await expect(
        capa.assertRiskAssessmentReadable({ id: 'u1' }, 'ra1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(riskAssessmentRepository.findOne).toHaveBeenCalled();
    });

    it('stores review when assessment is in team', async () => {
      const permissionService = {
        hasPermissions: jest.fn(async () => ({ teamIds: [1] })),
      };
      const riskAssessmentRepository = {
        findOne: jest.fn(async () => ({ id: 'ra1', teamId: 1, deleted: false })),
      };
      const saved: unknown[] = [];
      const ncRiskReviewRepository = {
        create: jest.fn((row) => row),
        save: jest.fn(async (row) => {
          saved.push(row);
          return row;
        }),
      };
      const capa = buildCapa({
        permissionService,
        riskAssessmentRepository,
        ncRiskReviewRepository,
      });
      const nc = new NonConformity();
      nc.id = 'nc1';
      const review = await capa.addRiskAssessmentReview(
        nc,
        { riskAssessmentId: 'ra1', outcome: 'no_change' },
        { id: 'u1' },
      );
      expect(review.riskAssessmentId).toBe('ra1');
      expect(saved).toHaveLength(1);
    });
  });

  describe('participants (AC-5)', () => {
    it('refuses participant row with both or neither identifiers', () => {
      const capa = buildCapa();
      expect(() =>
        capa.validateParticipantRow({ userId: 'u1', externalName: 'Ann', participantRole: 'worker' }),
      ).toThrow(BadRequestException);
      expect(() =>
        capa.validateParticipantRow({ participantRole: 'worker' }),
      ).toThrow(BadRequestException);
    });
  });

  describe('cause categories (AC-6)', () => {
    it('refuses duplicate category name', async () => {
      const ncCauseCategoryRepository = {
        create: jest.fn((row) => row),
        save: jest.fn(),
        createQueryBuilder: jest.fn(() => ({
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          getOne: jest.fn(async () => ({ id: 'existing' })),
        })),
      };
      const capa = buildCapa({ ncCauseCategoryRepository });
      await expect(
        capa.createCauseCategory({ name: 'People' }, 'u1'),
      ).rejects.toMatchObject({ response: { key: 'NON_CONFORMITY_095' } });
    });

    it('refuses delete when category is used on a cause', async () => {
      const ncCauseCategoryRepository = {
        findOne: jest.fn(async () => ({ id: 'cat1', deleted: false })),
        save: jest.fn(),
      };
      const rcaFiveWhyStepRepository = {
        count: jest.fn(async () => 1),
      };
      const rcaCeCauseRepository = {
        count: jest.fn(async () => 0),
      };
      const capa = buildCapa({
        ncCauseCategoryRepository,
        rcaFiveWhyStepRepository,
        rcaCeCauseRepository,
      });
      await expect(capa.deleteCauseCategory('cat1')).rejects.toMatchObject({
        response: { key: 'NON_CONFORMITY_096' },
      });
    });
  });

  describe('close rules integration (AC-3, AC-7)', () => {
    it('passes extent none_found without reviews', () => {
      expect(
        checkNcCloseRules({
          extentStatus: 'none_found',
          riskReviewCount: 0,
          hasInvestigation: false,
          workerParticipantCount: 0,
          noWorkerParticipationReason: null,
          investigationAction: null,
          codedCauseCount: 0,
        }),
      ).toBeNull();
    });

    it('requires coded cause for openRCA', () => {
      expect(
        checkNcCloseRules({
          extentStatus: 'none_found',
          riskReviewCount: 0,
          hasInvestigation: true,
          workerParticipantCount: 1,
          noWorkerParticipationReason: null,
          investigationAction: 'openRCA',
          codedCauseCount: 0,
        }),
      ).toBe('NON_CONFORMITY_092');
    });
  });
});

describe('Non-conformity WI-2030 registration and history (AC-8, AC-11)', () => {
  it('has @TrackChanges on required entities', () => {
    for (const entity of [
      NonConformity,
      Investigation,
      RootCauseAnalysis,
      NcCauseCategory,
      NcParticipant,
      NcRiskAssessmentReview,
    ]) {
      expect(Reflect.getMetadata(TRACK_KEY, entity)).toBe(true);
    }
  });

  it('registers non_conformity evidence type', async () => {
    const registry = new EvidenceRecordRegistry();
    const ncRepository = {
      findOne: jest.fn(async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        name: 'NC-1',
        teamId: 1,
        status: NCStatus.OPEN,
        dateReported: 1000,
        closedAt: null,
      })),
      find: jest.fn(async () => []),
    };
    const registration = new NonConformityEvidenceRegistration(
      registry,
      ncRepository as any,
    );
    registration.onModuleInit();
    const def = registry.get(EVIDENCE_RECORD_NON_CONFORMITY);
    expect(def).toBeDefined();
    expect(def?.defaultClauses).toEqual(['iso-45001:10.2']);
    expect(def?.permissionSubject).toBe(nonConformityPermission.subject);
    expect(await def?.teamOf?.('nc-1')).toBe(1);
    expect(def?.link?.('nc-1')).toBe('/act/non-conformities/nc-1');
  });

  it('includes nc_cause_categories in permission tree', () => {
    expect(
      nonConformityPermission.submodules?.some(
        (p) => p.subject === 'nc_cause_categories',
      ),
    ).toBe(true);
  });
});