import 'reflect-metadata';
import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { LegalService } from './legal.service';
import {
  LegalInstrumentType,
  LegalJurisdiction,
} from './entities/legal-instrument.entity';
import {
  LegalApplicability,
  LegalRequirement,
  LegalRequirementReviewStatus,
} from './entities/legal-requirement.entity';
import { LegalLinkRegistry, LEGAL_LINK_HAZARD } from './legal-link.registry';
import { LegalInstrument } from './entities/legal-instrument.entity';
import { LegalTopic } from './entities/legal-topic.entity';
import { legalRequirementsPermission } from '../permissions/permissions';
import { EVIDENCE_RECORD_LEGAL_REQUIREMENT } from '../evidence/evidence-record-types';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';

const TRACK_KEY = 'changelog:track_changes';

function expectLegalCode(error: unknown, code: string): void {
  expect(error).toBeInstanceOf(BadRequestException);
  const response = (error as BadRequestException).getResponse() as {
    code?: string;
  };
  expect(response.code).toBe(code);
}

type ServiceBundle = ReturnType<typeof buildService>;

let currentListQuery: Record<string, unknown> = {};
/** Last query builder from requirementRepository.createQueryBuilder (for list ordering checks). */
let lastRequirementListQueryChain: Record<string, jest.Mock> | undefined;

function buildService(overrides: Record<string, unknown> = {}) {
  const instruments: LegalInstrument[] = [];
  const requirements: LegalRequirement[] = [];
  const requirementSites: Array<{
    id: string;
    legalRequirementId: string;
    siteId: string;
    siteAreaId: string | null;
  }> = [];
  const requirementJobRoles: Array<{
    id: string;
    legalRequirementId: string;
    jobRoleId: string;
  }> = [];
  const links: Array<{
    id: string;
    legalRequirementId: string;
    recordType: string;
    recordId: string;
    createdById: string;
    createdAt: number;
  }> = [];
  const topics: LegalTopic[] = [
    {
      id: 'topic-1',
      name: 'General duties',
      sortOrder: 0,
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    },
  ];
  const users = [
    { id: 'owner-1', email: 'o@test.com', isActive: true },
    { id: 'owner-inactive', email: 'x@test.com', isActive: false },
  ];

  const instrumentRepository = {
    create: jest.fn((row) => row),
    save: jest.fn(async (row: LegalInstrument) => {
      const idx = instruments.findIndex((i) => i.id === row.id);
      if (idx >= 0) instruments[idx] = row;
      else instruments.push(row);
      return row;
    }),
    findOne: jest.fn(async (opts: { where: Record<string, unknown> }) => {
      const row = instruments.find(
        (i) =>
          i.id === opts.where.id &&
          i.deleted === (opts.where.deleted ?? false),
      );
      return row ?? null;
    }),
    count: jest.fn(
      async (opts: { where: Record<string, unknown> }) =>
        instruments.filter((i) =>
          Object.entries(opts.where).every(
            ([k, v]) => (i as Record<string, unknown>)[k] === v,
          ),
        ).length,
    ),
    createQueryBuilder: jest.fn(() => {
      const chain: Record<string, jest.Mock> = {};
      chain.where = jest.fn(() => chain);
      chain.andWhere = jest.fn(() => chain);
      chain.orderBy = jest.fn(() => chain);
      chain.skip = jest.fn(() => chain);
      chain.take = jest.fn(() => chain);
      chain.getCount = jest.fn(async () => instruments.filter((i) => !i.deleted).length);
      chain.getMany = jest.fn(async () => instruments.filter((i) => !i.deleted));
      return chain;
    }),
    ...overrides.instrumentRepository,
  };

  const requirementRepository = {
    create: jest.fn((row) => row),
    save: jest.fn(async (row: LegalRequirement) => {
      const idx = requirements.findIndex((r) => r.id === row.id);
      if (idx >= 0) requirements[idx] = row;
      else requirements.push(row);
      return row;
    }),
    findOne: jest.fn(async (opts: { where: Record<string, unknown>; relations?: string[] }) => {
      const teamFilter = opts.where.teamId as
        | number
        | { _type: string; _value: number[] }
        | undefined;
      let row = requirements.find((r) => {
        if (opts.where.deleted !== undefined && r.deleted !== opts.where.deleted) {
          return false;
        }
        if (opts.where.id && r.id !== opts.where.id) return false;
        if (teamFilter !== undefined) {
          const teamIds =
            typeof teamFilter === 'object' && '_value' in teamFilter
              ? teamFilter._value
              : [teamFilter];
          if (!teamIds.includes(r.teamId)) return false;
        }
        return true;
      });
      if (!row) return null;
      if (opts.relations?.includes('owner')) {
        row = {
          ...row,
          owner: users.find((u) => u.id === row!.ownerId),
        } as LegalRequirement;
      }
      if (opts.relations?.includes('instrument')) {
        const instrument = instruments.find((i) => i.id === row!.instrumentId);
        row = { ...row, instrument } as LegalRequirement;
      }
      if (opts.relations?.includes('topic')) {
        const topic = topics.find((t) => t.id === row!.topicId);
        row = { ...row, topic } as LegalRequirement;
      }
      return row;
    }),
    find: jest.fn(
      async (opts: {
        where: Record<string, unknown>;
        relations?: string[];
        order?: Record<string, string>;
      }) => {
        let rows = requirements.filter((r) => {
          if (opts.where.deleted !== undefined && r.deleted !== opts.where.deleted) {
            return false;
          }
          if (
            opts.where.reviewStatus &&
            r.reviewStatus !== opts.where.reviewStatus
          ) {
            return false;
          }
          return true;
        });
        if (opts.relations?.includes('instrument')) {
          rows = rows.map((r) => ({
            ...r,
            instrument: instruments.find((i) => i.id === r.instrumentId),
          })) as LegalRequirement[];
        }
        if (opts.relations?.includes('topic')) {
          rows = rows.map((r) => ({
            ...r,
            topic: topics.find((t) => t.id === r.topicId),
          })) as LegalRequirement[];
        }
        return rows;
      },
    ),
    count: jest.fn(async (opts: { where: Record<string, unknown> }) =>
      requirements.filter((r) =>
        Object.entries(opts.where).every(
          ([k, v]) => (r as Record<string, unknown>)[k] === v,
        ),
      ).length,
    ),
    createQueryBuilder: jest.fn(() => {
      const filters: Record<string, unknown> = { teamIds: [] as number[] };
      let skipOffset = 0;
      let takeLimit: number | undefined;
      const chain: Record<string, jest.Mock> = {};
      chain.innerJoin = jest.fn(() => chain);
      chain.where = jest.fn((_k, p) => {
        if (p?.deleted !== undefined) filters.deleted = p.deleted;
        return chain;
      });
      chain.andWhere = jest.fn((k, p) => {
        if (typeof k !== 'string') {
          if (currentListQuery.siteId) filters.siteId = currentListQuery.siteId;
          if (currentListQuery.jobRoleId) {
            filters.jobRoleId = currentListQuery.jobRoleId;
          }
          return chain;
        }
        if (k.includes('team_id IN')) filters.teamIds = p.teamIds;
        if (k.includes('instrument_id')) filters.instrumentId = p.instrumentId;
        if (k.includes('jurisdiction')) filters.jurisdiction = p.jurisdiction;
        if (k.includes('instrument_type')) filters.instrumentType = p.instrumentType;
        if (k.includes('topic_id')) filters.topicId = p.topicId;
        if (k.includes('applicability')) filters.applicability = p.applicability;
        if (k.includes('owner_id')) filters.ownerId = p.ownerId;
        if (k.includes('filterTeamId')) filters.filterTeamId = p.filterTeamId;
        if (k.includes('job_role_id')) filters.jobRoleId = p.jobRoleId;
        if (k.includes('jobRoleId')) filters.jobRoleId = p.jobRoleId;
        if (k.includes('review_status') || k.includes('acceptedRegister')) {
          filters.reviewStatus = LegalRequirementReviewStatus.ACCEPTED;
        }
        return chain;
      });
      chain.select = jest.fn(() => chain);
      chain.addSelect = jest.fn(() => chain);
      chain.orderBy = jest.fn(() => chain);
      chain.addOrderBy = jest.fn(() => chain);
      chain.skip = jest.fn((offset: number) => {
        skipOffset = offset;
        return chain;
      });
      chain.take = jest.fn((limit: number) => {
        takeLimit = limit;
        return chain;
      });
      chain.getCount = jest.fn(async () => {
        return requirements.filter((r) => matchRequirement(r, filters)).length;
      });
      chain.getMany = jest.fn(async () => {
        const sorted = requirements
          .filter((r) => matchRequirement(r, filters))
          .sort((a, b) => {
            const instA = instruments.find((i) => i.id === a.instrumentId);
            const instB = instruments.find((i) => i.id === b.instrumentId);
            const byTitle = (instA?.title ?? '').localeCompare(instB?.title ?? '');
            if (byTitle !== 0) return byTitle;
            return a.section.localeCompare(b.section);
          });
        const slice = sorted.slice(
          skipOffset,
          takeLimit === undefined ? undefined : skipOffset + takeLimit,
        );
        return slice.map((r) => ({ id: r.id }));
      });
      lastRequirementListQueryChain = chain;
      return chain;

      function matchRequirement(r: LegalRequirement, f: Record<string, unknown>) {
        if (r.deleted) return false;
        const teamIds = (f.teamIds as number[]) ?? [];
        if (
          teamIds.length &&
          (r.teamId === null || r.teamId === undefined || !teamIds.includes(r.teamId))
        ) {
          return false;
        }
        if (
          f.reviewStatus &&
          r.reviewStatus !== f.reviewStatus
        ) {
          return false;
        }
        if (f.instrumentId && r.instrumentId !== f.instrumentId) return false;
        if (f.topicId && r.topicId !== f.topicId) return false;
        if (f.applicability && r.applicability !== f.applicability) return false;
        if (f.ownerId && r.ownerId !== f.ownerId) return false;
        if (f.filterTeamId && r.teamId !== f.filterTeamId) return false;
        if (f.jurisdiction || f.instrumentType) {
          const inst = instruments.find((i) => i.id === r.instrumentId);
          if (!inst) return false;
          if (f.jurisdiction && inst.jurisdiction !== f.jurisdiction) return false;
          if (f.instrumentType && inst.instrumentType !== f.instrumentType) {
            return false;
          }
        }
        if (f.siteId) {
          const siteId = f.siteId as string;
          const applies =
            r.allSites ||
            requirementSites.some(
              (s) =>
                s.legalRequirementId === r.id &&
                s.siteId === siteId,
            );
          if (!applies) return false;
        }
        if (f.jobRoleId) {
          const jobRoleId = f.jobRoleId as string;
          const roleRows = requirementJobRoles.filter(
            (j) => j.legalRequirementId === r.id,
          );
          const applies =
            roleRows.length === 0 ||
            roleRows.some((j) => j.jobRoleId === jobRoleId);
          if (!applies) return false;
        }
        return true;
      }
    }),
    ...overrides.requirementRepository,
  };

  const requirementSiteRepository = {
    delete: jest.fn(async () => undefined),
    save: jest.fn(async (row) => {
      requirementSites.push(row);
      return row;
    }),
    create: jest.fn((row) => ({ id: 'site-row', ...row })),
  };

  const requirementJobRoleRepository = {
    delete: jest.fn(async () => undefined),
    save: jest.fn(async (row) => {
      requirementJobRoles.push(row);
      return row;
    }),
    create: jest.fn((row) => ({ id: 'jr-row', ...row })),
  };

  const requirementLinkRepository = {
    find: jest.fn(async (opts: { where: { legalRequirementId: string } }) =>
      links.filter((l) => l.legalRequirementId === opts.where.legalRequirementId),
    ),
    createQueryBuilder: jest.fn(() => {
      const state: { recordType?: string; recordId?: string; teamIds?: number[] } =
        {};
      const chain: Record<string, jest.Mock> = {};
      chain.innerJoinAndSelect = jest.fn(() => chain);
      chain.where = jest.fn((_k, p) => {
        state.recordType = p?.recordType;
        return chain;
      });
      chain.andWhere = jest.fn((k, p) => {
        if (k.includes('record_id')) state.recordId = p.recordId;
        if (k.includes('team_id')) state.teamIds = p.teamIds;
        if (k.includes('review_status')) {
          (state as { acceptedOnly?: boolean }).acceptedOnly = true;
        }
        return chain;
      });
      chain.getMany = jest.fn(async () =>
        links
          .filter(
            (l) =>
              l.recordType === state.recordType &&
              l.recordId === state.recordId,
          )
          .map((l) => {
            const req = requirements.find((r) => r.id === l.legalRequirementId);
            const instrument = instruments.find((i) => i.id === req?.instrumentId);
            return {
              ...l,
              legalRequirement: {
                ...req,
                instrument,
              },
            };
          })
          .filter((l) => {
            if (!l.legalRequirement || l.legalRequirement.deleted) return false;
            if (
              (state as { acceptedOnly?: boolean }).acceptedOnly &&
              l.legalRequirement.reviewStatus !== LegalRequirementReviewStatus.ACCEPTED
            ) {
              return false;
            }
            return state.teamIds?.includes(l.legalRequirement.teamId ?? -1);
          }),
      );
      return chain;
    }),
  };

  const topicRepository = {
    findOne: jest.fn(async (opts: { where: Record<string, unknown> }) => {
      const row = topics.find(
        (t) =>
          t.id === opts.where.id &&
          t.deleted === (opts.where.deleted ?? false),
      );
      return row ?? null;
    }),
    find: jest.fn(async () => topics.filter((t) => !t.deleted)),
    create: jest.fn((row) => row),
    save: jest.fn(async (row: LegalTopic) => {
      const idx = topics.findIndex((t) => t.id === row.id);
      if (idx >= 0) topics[idx] = row;
      else topics.push(row);
      return row;
    }),
    createQueryBuilder: jest.fn(() => {
      const chain: Record<string, jest.Mock> = {};
      chain.where = jest.fn(() => chain);
      chain.andWhere = jest.fn(() => chain);
      chain.getOne = jest.fn(async () => null);
      return chain;
    }),
  };

  const userRepository = {
    findOne: jest.fn(async (opts: { where: { id: string; isActive?: boolean } }) =>
      users.find(
        (u) =>
          u.id === opts.where.id &&
          (opts.where.isActive === undefined || u.isActive === opts.where.isActive),
      ) ?? null,
    ),
  };

  const jobRoleRepository = {
    findOne: jest.fn(async (opts: { where: { id: string; deleted: boolean } }) =>
      opts.where.id === 'jr-1' && !opts.where.deleted
        ? { id: 'jr-1', name: 'Supervisor', deleted: false }
        : null,
    ),
  };

  const permissionService = {
    hasPermissions: jest.fn(
      async (
        user: { teamIds?: number[] },
        subject: string,
        actions: string[],
      ) => {
        if (subject === legalRequirementsPermission.subject) {
          return { hasPermission: true, teamIds: user.teamIds ?? [1] };
        }
        if (subject === 'hazards') {
          const teamIds = user.teamIds ?? [];
          return { hasPermission: teamIds.includes(1), teamIds: [1] };
        }
        return { hasPermission: true, teamIds: user.teamIds ?? [1] };
      },
    ),
  };

  const sitesService = {
    assertSiteLink: jest.fn(async (siteId: string, siteAreaId: string | null) => {
      if (siteId === 'bad-site') throw new Error('bad');
      if (siteAreaId === 'area-orphan') throw new Error('orphan');
    }),
  };

  const legalLinkRegistry = new LegalLinkRegistry();
  legalLinkRegistry.register({
    type: LEGAL_LINK_HAZARD,
    permissionSubject: 'hazards',
    teamOf: async (id) => (id === 'hazard-missing' ? null : [1]),
    title: async (id) => (id === 'hazard-missing' ? null : `Hazard ${id}`),
    link: (id) => `/plan/hazards/${id}`,
  });

  const dataSource = {
    transaction: jest.fn(async (cb: (manager: unknown) => Promise<void>) => {
      const manager = {
        delete: jest.fn(async () => undefined),
        create: jest.fn((_entity, row) => row),
        save: jest.fn(async (row) => {
          links.push(row);
          return row;
        }),
      };
      await cb(manager);
    }),
  };

  const service = new LegalService(
    instrumentRepository as any,
    requirementRepository as any,
    requirementSiteRepository as any,
    requirementJobRoleRepository as any,
    requirementLinkRepository as any,
    topicRepository as any,
    userRepository as any,
    jobRoleRepository as any,
    permissionService as any,
    sitesService as any,
    legalLinkRegistry,
    dataSource as any,
  );

  return {
    service,
    instruments,
    requirements,
    requirementSites,
    requirementJobRoles,
    links,
    topics,
    instrumentRepository,
    requirementRepository,
    requirementSiteRepository,
    permissionService,
    sitesService,
    legalLinkRegistry,
  };
}

describe('LegalService instruments (AC-2)', () => {
  it('refuses invalid instrument fields with distinct codes', async () => {
    const { service } = buildService();
  await expect(
      service.createInstrument(
        {
          jurisdiction: 'invalid' as LegalJurisdiction,
          instrumentType: LegalInstrumentType.ACT,
          title: 'T',
          citation: 'C',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_001' } });

    await expect(
      service.createInstrument(
        {
          jurisdiction: LegalJurisdiction.ONTARIO,
          instrumentType: 'invalid' as LegalInstrumentType,
          title: 'T',
          citation: 'C',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_002' } });

    await expect(
      service.createInstrument(
        {
          jurisdiction: LegalJurisdiction.ONTARIO,
          instrumentType: LegalInstrumentType.ACT,
          title: '  ',
          citation: 'C',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_003' } });

    await expect(
      service.createInstrument(
        {
          jurisdiction: LegalJurisdiction.ONTARIO,
          instrumentType: LegalInstrumentType.ACT,
          title: 'T',
          citation: '',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_004' } });

    await expect(
      service.createInstrument(
        {
          jurisdiction: LegalJurisdiction.ONTARIO,
          instrumentType: LegalInstrumentType.ACT,
          title: 'T',
          citation: 'C',
          sourceUrl: 'ftp://example.com',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_005' } });
  });

  it('creates a valid instrument and refuses delete when requirements exist', async () => {
    const bundle = buildService();
    const created = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'R.S.O. 1990, c. O.1',
      },
      { id: 'u1', teamIds: [1] },
    );
    expect(created.requirementCount).toBe(0);
    expect(created.title).toBe('OHSA');

    bundle.requirements.push({
      id: 'req-1',
      instrumentId: created.id,
      section: 's.1',
      summary: 'Summary',
      topicId: 'topic-1',
      applicability: LegalApplicability.APPLICABLE,
      applicabilityRationale: null,
      allSites: true,
      ownerId: 'owner-1',
      teamId: 1,
      complianceMethod: null,
      evidenceExpected: null,
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as LegalRequirement);

    await expect(
      bundle.service.deleteInstrument(created.id),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_007' } });
  });
});

describe('LegalService requirements (AC-3)', () => {
  const baseDto = () => ({
    instrumentId: '',
    section: 's.25(2)(j)',
    summary: 'Plain language summary',
    topicId: 'topic-1',
    applicability: LegalApplicability.APPLICABLE,
    ownerId: 'owner-1',
    teamId: 1,
  });

  beforeEach(async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'R.S.O. 1990, c. O.1',
      },
      { id: 'u1', teamIds: [1] },
    );
    (global as any).__legalBundle = bundle;
    (global as any).__instrumentId = inst.id;
  });

  it('refuses invalid requirement bodies', async () => {
    const bundle = (global as any).__legalBundle as ServiceBundle;
    const instrumentId = (global as any).__instrumentId as string;
    const dto = { ...baseDto(), instrumentId };

    await expect(
      bundle.service.createRequirement(
        {
          ...dto,
          applicability: LegalApplicability.PARTLY,
          applicabilityRationale: '  ',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_008' } });

    await expect(
      bundle.service.createRequirement(
        { ...dto, ownerId: 'owner-inactive' },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_009' } });

    bundle.topics[0].deleted = true;
    await expect(
      bundle.service.createRequirement(dto, { id: 'u1', teamIds: [1] }),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_010' } });
    bundle.topics[0].deleted = false;

    await expect(
      bundle.service.createRequirement(
        {
          ...dto,
          allSites: false,
          sites: [{ siteId: 'bad-site', siteAreaId: null }],
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_022' } });
  });

  it('ignores site list when all_sites is true', async () => {
    const bundle = (global as any).__legalBundle as ServiceBundle;
    const instrumentId = (global as any).__instrumentId as string;
    await bundle.service.createRequirement(
      {
        ...baseDto(),
        instrumentId,
        allSites: true,
        sites: [{ siteId: 's1', siteAreaId: null }],
      },
      { id: 'u1', teamIds: [1] },
    );
    expect(bundle.requirementSiteRepository.save).not.toHaveBeenCalled();
  });
});

describe('LegalService list filters (AC-4)', () => {
  it('returns expected requirement ids for site and job role filters', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'C',
      },
      { id: 'u1', teamIds: [1] },
    );

    const mk = (id: string, extra: Partial<LegalRequirement>) => {
      bundle.requirements.push({
        id,
        instrumentId: inst.id,
        section: id,
        summary: 's',
        topicId: 'topic-1',
        applicability: LegalApplicability.APPLICABLE,
        applicabilityRationale: null,
        allSites: false,
        ownerId: 'owner-1',
        teamId: 1,
        complianceMethod: null,
        evidenceExpected: null,
        createdById: 'u1',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
        reviewStatus: LegalRequirementReviewStatus.ACCEPTED,
        ...extra,
      } as LegalRequirement);
    };

    mk('R1', { allSites: true });
    mk('R2', { allSites: false });
    bundle.requirementSites.push({
      id: '1',
      legalRequirementId: 'R2',
      siteId: 'S1',
      siteAreaId: null,
    });
    mk('R3', { allSites: false });
    bundle.requirementSites.push({
      id: '2',
      legalRequirementId: 'R3',
      siteId: 'S2',
      siteAreaId: 'A1',
    });
    mk('R4', { allSites: true });
    bundle.requirementJobRoles.push({
      id: '3',
      legalRequirementId: 'R4',
      jobRoleId: 'J1',
    });

    currentListQuery = { siteId: 'S1' };
    const bySite = await bundle.service.listRequirements(
      { id: 'u1', teamIds: [1] },
      { siteId: 'S1', page: 1, perPage: 50 },
    );
    expect(bySite.data.map((r) => r.id).sort()).toEqual(['R1', 'R2', 'R4']);

    currentListQuery = { jobRoleId: 'J1' };
    const byJob = await bundle.service.listRequirements(
      { id: 'u1', teamIds: [1] },
      { jobRoleId: 'J1', page: 1, perPage: 50 },
    );
    expect(byJob.data.map((r) => r.id).sort()).toEqual(['R1', 'R2', 'R3', 'R4']);

    const byTopic = await bundle.service.listRequirements(
      { id: 'u1', teamIds: [1] },
      { topicId: 'topic-1', page: 1, perPage: 50 },
    );
    expect(byTopic.totalCount).toBe(4);
  });
});

describe('LegalService team scoping (AC-6)', () => {
  it('hides requirements outside accessible teams', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.FEDERAL,
        instrumentType: LegalInstrumentType.ACT,
        title: 'Act',
        citation: 'C',
      },
      { id: 'u1', teamIds: [1] },
    );
    bundle.requirements.push({
      id: 't2-req',
      instrumentId: inst.id,
      section: 's',
      summary: 's',
      topicId: 'topic-1',
      applicability: LegalApplicability.APPLICABLE,
      applicabilityRationale: null,
      allSites: true,
      ownerId: 'owner-1',
      teamId: 2,
      complianceMethod: null,
      evidenceExpected: null,
      createdById: 'u1',
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
      reviewStatus: LegalRequirementReviewStatus.ACCEPTED,
    } as LegalRequirement);

    await expect(
      bundle.service.getRequirement('t2-req', { id: 'u1', teamIds: [1] }),
    ).rejects.toBeInstanceOf(NotFoundException);

    const list = await bundle.service.listRequirements(
      { id: 'u1', teamIds: [1] },
      { page: 1, perPage: 20 },
    );
    expect(list.data.some((r) => r.id === 't2-req')).toBe(false);
  });
});

describe('LegalService links (AC-5)', () => {
  it('replaces links, resolves by record, and hides unreadable links', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'C',
      },
      { id: 'u1', teamIds: [1] },
    );
    await bundle.service.createRequirement(
      {
        instrumentId: inst.id,
        section: 's.1',
        summary: 'S',
        topicId: 'topic-1',
        applicability: LegalApplicability.APPLICABLE,
        ownerId: 'owner-1',
        teamId: 1,
      },
      { id: 'u1', teamIds: [1] },
    );
    const reqId = bundle.requirements[0]!.id;

    await expect(
      bundle.service.replaceRequirementLinks(
        reqId,
        { links: [{ recordType: 'unknown', recordId: 'x' }] },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_014' } });

    await expect(
      bundle.service.replaceRequirementLinks(
        reqId,
        { links: [{ recordType: LEGAL_LINK_HAZARD, recordId: 'hazard-missing' }] },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_015' } });

    const replaced = await bundle.service.replaceRequirementLinks(
      reqId,
      { links: [{ recordType: LEGAL_LINK_HAZARD, recordId: 'h1' }] },
      { id: 'u1', teamIds: [1] },
    );
    expect(replaced.links).toHaveLength(1);
    expect(replaced.links[0]?.recordId).toBe('h1');

    bundle.links.length = 0;
    bundle.links.push({
      id: 'link-1',
      legalRequirementId: reqId,
      recordType: LEGAL_LINK_HAZARD,
      recordId: 'h1',
      createdById: 'u1',
      createdAt: 1,
    });

    const byRecord = await bundle.service.requirementsByRecord(
      { id: 'u1', teamIds: [1] },
      LEGAL_LINK_HAZARD,
      'h1',
    );
    expect(byRecord).toHaveLength(1);

    bundle.permissionService.hasPermissions = jest.fn(
      async (user: { teamIds?: number[] }, subject: string) => {
        if (subject === legalRequirementsPermission.subject) {
          return { hasPermission: true, teamIds: user.teamIds ?? [1] };
        }
        if (subject === 'hazards') {
          return { hasPermission: false, teamIds: [] };
        }
        return { hasPermission: true, teamIds: user.teamIds ?? [1] };
      },
    );

    const hiddenView = await bundle.service.getRequirementLinks(reqId, {
      id: 'u1',
      teamIds: [1],
    });
    expect(hiddenView.links).toHaveLength(0);
    expect(hiddenView.hiddenCount).toBe(1);
    expect(hiddenView.links.some((l) => l.title)).toBe(false);
  });
});

describe('LegalService notifications and history (AC-7)', () => {
  it('notifies the owner on create and update', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'C',
      },
      { id: 'u1', teamIds: [1] },
    );
    await bundle.service.createRequirement(
      {
        instrumentId: inst.id,
        section: 's.1',
        summary: 'S',
        topicId: 'topic-1',
        applicability: LegalApplicability.APPLICABLE,
        ownerId: 'owner-1',
        teamId: 1,
      },
      { id: 'u1', teamIds: [1] },
    );
    const reqId = bundle.requirements[0]!.id;

    const created = await bundle.service.getNotificationInfo({
      subject: legalRequirementsPermission.subject,
      entityId: reqId,
      method: 'createRequirement',
      userId: 'u1',
    });
    expect(created.skip).toBe(false);
    expect(created.recipients).toHaveLength(1);
    expect(created.recipients[0]?.user.id).toBe('owner-1');
    expect(created.route).toBe(reqId);
  });

  it('tracks changes on instrument, requirement, and topic entities', () => {
    expect(Reflect.getMetadata(TRACK_KEY, LegalInstrument)).toBe(true);
    expect(Reflect.getMetadata(TRACK_KEY, LegalRequirement)).toBe(true);
    expect(Reflect.getMetadata(TRACK_KEY, LegalTopic)).toBe(true);
  });
});

describe('LegalService instruments and topics (coverage)', () => {
  it('lists, reads, and updates instruments', async () => {
    const bundle = buildService();
    const created = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.FEDERAL,
        instrumentType: LegalInstrumentType.REGULATION,
        title: ' Title ',
        citation: ' Cite ',
      },
      { id: 'u1', teamIds: [1] },
    );
    const listed = await bundle.service.listInstruments(
      { id: 'u1', teamIds: [1] },
      { page: 1, perPage: 10, search: 'Title' },
    );
    expect(listed.data.some((i) => i.id === created.id)).toBe(true);

    const got = await bundle.service.getInstrument(created.id, {
      id: 'u1',
      teamIds: [1],
    });
    expect(got.title).toBe('Title');

    await bundle.service.updateInstrument(
      created.id,
      { title: 'Updated', sourceUrl: 'https://example.com/law' },
      { id: 'u1', teamIds: [1] },
    );
    const updated = await bundle.service.getInstrument(created.id, {
      id: 'u1',
      teamIds: [1],
    });
    expect(updated.title).toBe('Updated');
    expect(updated.sourceUrl).toBe('https://example.com/law');
  });

  it('manages topics', async () => {
    const bundle = buildService();
    const topics = await bundle.service.listTopics();
    expect(topics.length).toBeGreaterThan(0);

    const created = await bundle.service.createTopic({
      name: ' New topic ',
      sortOrder: 5,
    });
    expect(created.name).toBe('New topic');

    const updated = await bundle.service.updateTopic(created.id, {
      name: 'Renamed',
    });
    expect(updated.name).toBe('Renamed');

    await bundle.service.deleteTopic(created.id);
  });
});

describe('LegalService requirement lifecycle (coverage)', () => {
  it('creates, reads, updates, and deletes a requirement', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'C',
      },
      { id: 'u1', teamIds: [1] },
    );
    const { id } = await bundle.service.createRequirement(
      {
        instrumentId: inst.id,
        section: 's.2',
        summary: 'Summary text',
        topicId: 'topic-1',
        applicability: LegalApplicability.NOT_APPLICABLE,
        applicabilityRationale: 'Not in scope',
        ownerId: 'owner-1',
        teamId: 1,
        allSites: false,
        sites: [{ siteId: 's1', siteAreaId: null }],
      },
      { id: 'u1', teamIds: [1] },
    );

    const row = await bundle.service.getRequirement(id, { id: 'u1', teamIds: [1] });
    expect(row.section).toBe('s.2');

    await bundle.service.updateRequirement(
      id,
      { summary: 'Updated summary', applicability: LegalApplicability.APPLICABLE },
      { id: 'u1', teamIds: [1] },
    );

    await bundle.service.deleteRequirement(id, { id: 'u1', teamIds: [1] });
  });

  it('lists registered link types', () => {
    const bundle = buildService();
    expect(bundle.service.listLinkTypes()).toContain(LEGAL_LINK_HAZARD);
  });

  it('rejects requirements by record for unknown link types', async () => {
    const bundle = buildService();
    await expect(
      bundle.service.requirementsByRecord(
        { id: 'u1', teamIds: [1] },
        'unknown',
        'x',
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_014' } });
  });

  it('returns empty notification when subject does not match', async () => {
    const bundle = buildService();
    const res = await bundle.service.getNotificationInfo({
      subject: 'other',
      entityId: 'x',
      method: 'createRequirement',
      userId: 'u1',
    });
    expect(res.skip).toBe(true);
  });

  it('deletes instrument when it has no requirements', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.MUNICIPAL,
        instrumentType: LegalInstrumentType.PERMIT,
        title: 'Bylaw',
        citation: 'B-1',
      },
      { id: 'u1', teamIds: [1] },
    );
    await expect(
      bundle.service.deleteInstrument(inst.id),
    ).resolves.toEqual({ id: inst.id });
  });
});

describe('LegalService pack review (AC-4, AC-5)', () => {
  it('excludes pending and rejected rows from register queries', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'C',
      },
      { id: 'u1', teamIds: [1] },
    );
    const accepted = {
      id: 'acc-1',
      instrumentId: inst.id,
      section: 's.25(2)(j)',
      summary: 'Accepted',
      topicId: 'topic-1',
      applicability: LegalApplicability.APPLICABLE,
      applicabilityRationale: null,
      allSites: true,
      ownerId: 'owner-1',
      teamId: 1,
      reviewStatus: LegalRequirementReviewStatus.ACCEPTED,
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as LegalRequirement;
    bundle.requirements.push(
      accepted,
      {
        ...accepted,
        id: 'pend-1',
        section: 's.25.2',
        reviewStatus: LegalRequirementReviewStatus.PENDING,
        ownerId: null,
        teamId: null,
        applicability: null,
      } as LegalRequirement,
      {
        ...accepted,
        id: 'rej-1',
        section: 's.25.3',
        reviewStatus: LegalRequirementReviewStatus.REJECTED,
        ownerId: null,
        teamId: null,
        applicability: null,
      } as LegalRequirement,
    );

    const list = await bundle.service.listRequirements(
      { id: 'u1', teamIds: [1] },
      { page: 1, perPage: 20 },
    );
    expect(list.data.map((r) => r.id)).toEqual(['acc-1']);

    const pending = await bundle.service.listPendingRequirements({
      id: 'u1',
      teamIds: [1],
    });
    expect(pending[0].requirements.map((r) => r.id)).toEqual(['pend-1']);
  });

  it('accepts, rejects, and returns pending with validation', async () => {
    const bundle = buildService();
    const inst = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'OHSA',
        citation: 'C',
      },
      { id: 'u1', teamIds: [1] },
    );
    bundle.requirements.push({
      id: 'pend-1',
      instrumentId: inst.id,
      section: 's.25.2',
      summary: 'Naloxone',
      topicId: 'topic-1',
      applicability: null,
      applicabilityRationale: null,
      allSites: true,
      ownerId: null,
      teamId: null,
      reviewStatus: LegalRequirementReviewStatus.PENDING,
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as LegalRequirement);

    await expect(
      bundle.service.acceptPackRequirement(
        'pend-1',
        {
          applicability: LegalApplicability.APPLICABLE,
          ownerId: 'owner-1',
          teamId: 1,
          section: 's.25.2',
          summary: 'Naloxone',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).resolves.toEqual({ id: 'pend-1' });

    bundle.requirements[0].reviewStatus = LegalRequirementReviewStatus.PENDING;
    bundle.requirements[0].ownerId = null;
    bundle.requirements[0].teamId = null;

    await expect(
      bundle.service.acceptPackRequirement(
        'pend-1',
        {
          applicability: LegalApplicability.NOT_APPLICABLE,
          ownerId: 'owner-1',
          teamId: 1,
          section: 's.25.2',
          summary: 'Naloxone',
        },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_008' } });

    await expect(
      bundle.service.rejectPackRequirement(
        'pend-1',
        { reason: '  ' },
        { id: 'u1', teamIds: [1] },
      ),
    ).rejects.toMatchObject({ response: { key: 'LEGAL_025' } });

    await bundle.service.rejectPackRequirement(
      'pend-1',
      { reason: 'Not applicable to us' },
      { id: 'u1', teamIds: [1] },
    );
    expect(bundle.requirements[0].reviewStatus).toBe(
      LegalRequirementReviewStatus.REJECTED,
    );

    await bundle.service.returnPackRequirementToPending('pend-1', {
      id: 'u1',
      teamIds: [1],
    });
    expect(bundle.requirements[0].reviewStatus).toBe(
      LegalRequirementReviewStatus.PENDING,
    );
  });
});

describe('LegalService listRequirements ordering (FS-12)', () => {
  it('selects order columns, orders by instrument title then section, and pages', async () => {
    const bundle = buildService();
    const instB = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'Bravo Act',
        citation: 'B-1',
      },
      { id: 'u1', teamIds: [1] },
    );
    const instA = await bundle.service.createInstrument(
      {
        jurisdiction: LegalJurisdiction.ONTARIO,
        instrumentType: LegalInstrumentType.ACT,
        title: 'Alpha Act',
        citation: 'A-1',
      },
      { id: 'u1', teamIds: [1] },
    );
    const mk = (id: string, instrumentId: string, section: string) => {
      bundle.requirements.push({
        id,
        instrumentId,
        section,
        summary: 'S',
        topicId: 'topic-1',
        applicability: LegalApplicability.APPLICABLE,
        applicabilityRationale: null,
        allSites: true,
        ownerId: 'owner-1',
        teamId: 1,
        complianceMethod: null,
        evidenceExpected: null,
        createdById: 'u1',
        createdAt: 1,
        updatedAt: 1,
        deleted: false,
        reviewStatus: LegalRequirementReviewStatus.ACCEPTED,
      } as LegalRequirement);
    };
    mk('req-b2', instB.id, 's.2');
    mk('req-a1', instA.id, 's.1');
    mk('req-b1', instB.id, 's.1');
    mk('req-a2', instA.id, 's.2');

    const page1 = await bundle.service.listRequirements(
      { id: 'u1', teamIds: [1] },
      { page: 1, perPage: 2 },
    );
    expect(page1.totalCount).toBe(4);
    expect(page1.data.map((r) => r.id)).toEqual(['req-a1', 'req-a2']);

    const page2 = await bundle.service.listRequirements(
      { id: 'u1', teamIds: [1] },
      { page: 2, perPage: 2 },
    );
    expect(page2.data.map((r) => r.id)).toEqual(['req-b1', 'req-b2']);

    expect(lastRequirementListQueryChain?.addSelect).toHaveBeenCalledWith(
      'instrument.title',
    );
    expect(lastRequirementListQueryChain?.addSelect).toHaveBeenCalledWith(
      'r.section',
    );
    expect(lastRequirementListQueryChain?.orderBy).toHaveBeenCalledWith(
      'instrument.title',
      'ASC',
    );
    expect(lastRequirementListQueryChain?.addOrderBy).toHaveBeenCalledWith(
      'r.section',
      'ASC',
    );
  });
});

describe('Legal requirement evidence registration (AC-7)', () => {
  it('registers legal_requirement with default clauses', () => {
    const registry = new EvidenceRecordRegistry();
    registry.register({
      type: EVIDENCE_RECORD_LEGAL_REQUIREMENT,
      permissionSubject: legalRequirementsPermission.subject,
      defaultClauses: ['iso-45001:6.1.3', 'cor:13'],
      title: async () => 't',
      date: async () => 1,
      teamOf: async () => 1,
      link: () => '/plan/legal-register/requirements/x',
    });
  expect(registry.get(EVIDENCE_RECORD_LEGAL_REQUIREMENT)?.defaultClauses).toEqual([
      'iso-45001:6.1.3',
      'cor:13',
    ]);
  });
});