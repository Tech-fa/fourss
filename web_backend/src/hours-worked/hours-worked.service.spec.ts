import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { HoursWorked, HoursWorkedSource } from './entities/hours-worked.entity';
import { HoursWorkedService } from './hours-worked.service';
import { Site, SiteType } from '../sites/entities/site.entity';
import { fromLocalDate } from '../util/deadline';

describe('HoursWorkedService', () => {
  const siteS: Site = {
    id: 'site-s',
    name: 'Site S',
    code: 'S',
    type: SiteType.PLANT,
    addressLine1: null,
    addressLine2: null,
    city: null,
    province: 'ON',
    postalCode: null,
    country: 'CA',
    timeZone: 'America/Toronto',
    activeFrom: fromLocalDate('2026-06-15', 'America/Toronto'),
    activeTo: null,
    ownerUserId: null,
    isMainOffice: false,
    createdById: null,
    createdAt: 0,
    updatedAt: 0,
    deleted: false,
  };

  let service: HoursWorkedService;
  let hoursRows: HoursWorked[] = [];
  const hoursRepo = {
    createQueryBuilder: jest.fn(() => {
      const chain = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn(async () =>
          hoursRows.filter((r) => !r.deleted),
        ),
        getManyAndCount: jest.fn(async () => [
          hoursRows.filter((r) => !r.deleted),
          hoursRows.filter((r) => !r.deleted).length,
        ]),
        getOne: jest.fn(async () => null),
      };
      return chain;
    }),
    findOne: jest.fn(async ({ where }: { where: { id?: string } }) =>
      hoursRows.find((r) => r.id === where.id && !r.deleted) ?? null,
    ),
    manager: {
      transaction: jest.fn(async (fn: (m: unknown) => Promise<unknown>) => {
        const manager = {
          getRepository: () => ({
            create: (entity: HoursWorked) => entity,
            save: async (entity: HoursWorked) => {
              hoursRows.push(entity);
              return entity;
            },
            createQueryBuilder: () => ({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              getOne: jest.fn(async () => null),
            }),
          }),
        };
        return fn(manager);
      }),
    },
    save: jest.fn(async (entity: HoursWorked) => {
      const idx = hoursRows.findIndex((r) => r.id === entity.id);
      if (idx >= 0) {
        hoursRows[idx] = entity;
      }
      return entity;
    }),
  };

  const siteRepo = {
    findOne: jest.fn(async ({ where }: { where: { id: string } }) => {
      if (where.id === siteS.id && !siteS.deleted) {
        return siteS;
      }
      return null;
    }),
  };

  beforeEach(async () => {
    hoursRows = [];
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-15T12:00:00-05:00'));

    const module = await Test.createTestingModule({
      providers: [
        HoursWorkedService,
        { provide: getRepositoryToken(HoursWorked), useValue: hoursRepo },
        { provide: getRepositoryToken(Site), useValue: siteRepo },
      ],
    }).compile();

    service = module.get(HoursWorkedService);
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('refuses invalid cases and stores valid June 2026 entry (AC-2)', async () => {
    await expect(
      service.create(
        {
          siteId: siteS.id,
          period: '2026-05',
          employeeHours: 1,
          contractorHours: 0,
        },
        { id: 'u1' },
      ),
    ).rejects.toMatchObject({
      response: { key: 'HOURS_004' },
    });

    await expect(
      service.create(
        {
          siteId: siteS.id,
          period: '2027-01',
          employeeHours: 1,
          contractorHours: 0,
        },
        { id: 'u1' },
      ),
    ).rejects.toMatchObject({
      response: { key: 'HOURS_003' },
    });

    await expect(
      service.create(
        {
          siteId: siteS.id,
          period: '2026-06',
          employeeHours: '-1',
          contractorHours: '0',
        },
        { id: 'u1' },
      ),
    ).rejects.toMatchObject({
      response: { key: 'HOURS_005' },
    });

    await expect(
      service.create(
        {
          siteId: siteS.id,
          period: '2026-06',
          employeeHours: '1.234',
          contractorHours: 0,
        },
        { id: 'u1' },
      ),
    ).rejects.toMatchObject({
      response: { key: 'HOURS_006' },
    });

    hoursRows.push({
      id: 'existing',
      siteId: siteS.id,
      period: '2026-07',
      employeeHours: '1.00',
      contractorHours: '0.00',
      source: HoursWorkedSource.MANUAL,
      note: null,
      createdById: 'u1',
      updatedById: 'u1',
      createdAt: 0,
      updatedAt: 0,
      deleted: false,
    });
    hoursRepo.manager.transaction = jest.fn(async (fn) => {
      const manager = {
        getRepository: () => ({
          create: (entity: HoursWorked) => entity,
          save: async (entity: HoursWorked) => entity,
          createQueryBuilder: () => ({
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            getOne: jest.fn(async () =>
              hoursRows.find(
                (r) =>
                  !r.deleted && r.siteId === siteS.id && r.period === '2026-07',
              ) ?? null,
            ),
          }),
        }),
      };
      return fn(manager);
    });

    await expect(
      service.create(
        {
          siteId: siteS.id,
          period: '2026-07',
          employeeHours: 2,
          contractorHours: 0,
        },
        { id: 'u1' },
      ),
    ).rejects.toMatchObject({
      response: { key: 'HOURS_008' },
    });

    hoursRepo.manager.transaction = jest.fn(async (fn) => {
      const manager = {
        getRepository: () => ({
          create: (entity: HoursWorked) => entity,
          save: async (entity: HoursWorked) => {
            hoursRows.push(entity);
            return entity;
          },
          createQueryBuilder: () => ({
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            getOne: jest.fn(async () => null),
          }),
        }),
      };
      return fn(manager);
    });

    const saved = await service.create(
      {
        siteId: siteS.id,
        period: '2026-06',
        employeeHours: '1200.50',
        contractorHours: 300,
      },
      { id: 'u1' },
    );
    expect(saved.employeeHours).toBe(1200.5);
    expect(saved.contractorHours).toBe(300);
    expect(saved.totalHours).toBe(1500.5);
  });

  it('totals match entry sums (AC-3)', async () => {
    hoursRows = [
      {
        id: '1',
        siteId: 'a',
        period: '2026-01',
        employeeHours: '100.00',
        contractorHours: '10.00',
        source: HoursWorkedSource.MANUAL,
        note: null,
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: 0,
        updatedAt: 0,
        deleted: false,
      },
      {
        id: '2',
        siteId: 'a',
        period: '2026-02',
        employeeHours: '50.50',
        contractorHours: '0.50',
        source: HoursWorkedSource.MANUAL,
        note: null,
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: 0,
        updatedAt: 0,
        deleted: false,
      },
      {
        id: '3',
        siteId: 'b',
        period: '2026-01',
        employeeHours: '200.00',
        contractorHours: '25.00',
        source: HoursWorkedSource.MANUAL,
        note: null,
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: 0,
        updatedAt: 0,
        deleted: false,
      },
    ];

    const all = await service.totals({
      from: '2026-01',
      to: '2026-03',
    });
    expect(all.overall).toEqual({
      employeeHours: 350.5,
      contractorHours: 35.5,
      totalHours: 386,
    });
    expect(all.bySite.a).toEqual({
      employeeHours: 150.5,
      contractorHours: 10.5,
      totalHours: 161,
    });
    expect(all.bySiteMonth.a['2026-02'].totalHours).toBe(51);

    expect(all.bySite.b.totalHours).toBe(225);
  });
});