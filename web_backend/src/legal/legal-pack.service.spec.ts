import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LegalPackService } from './legal-pack.service';
import {
  LegalInstrument,
  LegalInstrumentType,
  LegalJurisdiction,
} from './entities/legal-instrument.entity';
import {
  LegalPackSector,
  LegalRequirement,
  LegalRequirementReviewStatus,
} from './entities/legal-requirement.entity';
import { LegalTopic } from './entities/legal-topic.entity';
import { LEGAL_TOPIC_SEED_NAMES } from './legal-topics.seed';

describe('LegalPackService (AC-3)', () => {
  const instruments: LegalInstrument[] = [];
  const requirements: LegalRequirement[] = [];
  const topics: LegalTopic[] = LEGAL_TOPIC_SEED_NAMES.map((name, idx) => ({
    id: `topic-${idx}`,
    name,
    sortOrder: idx,
    createdAt: 1,
    updatedAt: 1,
    deleted: false,
  }));

  const instrumentRepository = {
    findOne: jest.fn(async (opts: { where: { packKey?: string } }) =>
      instruments.find((i) => i.packKey === opts.where.packKey) ?? null,
    ),
    create: jest.fn((row) => row),
    save: jest.fn(async (row: LegalInstrument) => {
      const idx = instruments.findIndex((i) => i.id === row.id);
      if (idx >= 0) instruments[idx] = row;
      else instruments.push(row);
      return row;
    }),
  };

  const requirementRepository = {
    findOne: jest.fn(async (opts: { where: { packKey?: string } }) =>
      requirements.find((r) => r.packKey === opts.where.packKey) ?? null,
    ),
    create: jest.fn((row) => row),
    save: jest.fn(async (row: LegalRequirement) => {
      const idx = requirements.findIndex((r) => r.id === row.id);
      if (idx >= 0) requirements[idx] = { ...requirements[idx], ...row };
      else requirements.push(row);
      return row;
    }),
    createQueryBuilder: jest.fn(() => {
      const chain: Record<string, jest.Mock> = {};
      const self = () => chain;
      chain.innerJoin = jest.fn(self);
      chain.where = jest.fn(self);
      chain.andWhere = jest.fn(self);
      chain.select = jest.fn(self);
      chain.addSelect = jest.fn(self);
      chain.groupBy = jest.fn(self);
      chain.getRawMany = jest.fn(async () => []);
      return chain;
    }),
  };

  const topicRepository = {
    find: jest.fn(async () => topics.filter((t) => !t.deleted)),
  };

  const manager = {
    getRepository: jest.fn((entity: unknown) => {
      if (entity === LegalInstrument) return instrumentRepository;
      if (entity === LegalRequirement) return requirementRepository;
      throw new Error('unknown entity');
    }),
  };

  const dataSource = {
    transaction: jest.fn(async (fn: (m: typeof manager) => Promise<void>) =>
      fn(manager),
    ),
  } as unknown as DataSource;

  const service = new LegalPackService(
    instrumentRepository as never,
    requirementRepository as never,
    topicRepository as never,
    dataSource,
  );

  beforeEach(() => {
    instruments.length = 0;
    requirements.length = 0;
    jest.clearAllMocks();
  });

  it('lists pack status and refuses empty sector selection', async () => {
    const packs = await service.listPacks();
    expect(packs[0].packId).toBe('ontario');
    expect(packs[0].packVersion).toBe('2026.12');
    await expect(service.loadOntarioPack([], 'admin')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('loads industrial sectors only, then adds construction without mutating existing rows', async () => {
    const pack = service.readOntarioPackFile();
    const industrialRows = pack.instruments.flatMap((i) =>
      i.requirements.filter((r) => r.sector === 'all' || r.sector === 'industrial'),
    );
    const constructionOnly = pack.instruments.flatMap((i) =>
      i.requirements.filter((r) => r.sector === 'construction'),
    );

    const first = await service.loadOntarioPack(['industrial'], 'admin-1');
    expect(first.instrumentsInserted).toBe(pack.instruments.length);
    expect(first.requirementsInserted).toBe(industrialRows.length);
    expect(requirements).toHaveLength(industrialRows.length);
    for (const row of requirements) {
      expect(row.reviewStatus).toBe(LegalRequirementReviewStatus.PENDING);
      expect(row.ownerId).toBeNull();
      expect(row.teamId).toBeNull();
      expect(row.applicability).toBeNull();
    }
    expect(
      requirements.some((r) => r.sector === LegalPackSector.CONSTRUCTION),
    ).toBe(false);

    const edited = requirements[0];
    const beforeUpdatedAt = edited.updatedAt;
    edited.summary = 'Customer edited summary';
    edited.reviewStatus = LegalRequirementReviewStatus.ACCEPTED;
    edited.ownerId = 'owner-1';
    edited.teamId = 1;
    edited.applicability = null;

    const second = await service.loadOntarioPack(['industrial', 'construction'], 'admin-1');
    expect(second.instrumentsInserted).toBe(0);
    expect(second.requirementsInserted).toBe(constructionOnly.length);
    expect(requirements).toHaveLength(industrialRows.length + constructionOnly.length);
    expect(edited.summary).toBe('Customer edited summary');
    expect(edited.reviewStatus).toBe(LegalRequirementReviewStatus.ACCEPTED);
    expect(edited.updatedAt).toBe(beforeUpdatedAt);
  });
});