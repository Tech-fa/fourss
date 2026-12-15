import { DataSource, EntityManager } from 'typeorm';
import { Site, SiteType } from '../sites/entities/site.entity';
import * as importHelpers from '../imports/kinds/import-helpers';
import { HoursWorked, HoursWorkedSource } from './entities/hours-worked.entity';
import { HoursWorkedImportKind } from './hours-worked.import-kind';
import { HoursWorkedService } from './hours-worked.service';
import { fromLocalDate } from '../util/deadline';

describe('HoursWorkedImportKind (AC-4)', () => {
  const site = {
    id: 's1',
    name: 'Plant',
    code: 'P1',
    type: SiteType.PLANT,
    timeZone: 'America/Toronto',
    activeFrom: fromLocalDate('2020-01-01', 'America/Toronto'),
    activeTo: null,
    deleted: false,
  } as Site;

  let hoursRows: HoursWorked[] = [];
  let hoursService: HoursWorkedService;
  let kind: HoursWorkedImportKind;
  let manager: EntityManager;

  beforeEach(() => {
    hoursRows = [
      {
        id: 'existing',
        siteId: site.id,
        period: '2026-02',
        employeeHours: '10.00',
        contractorHours: '1.00',
        source: HoursWorkedSource.MANUAL,
        note: null,
        createdById: 'u1',
        updatedById: 'u1',
        createdAt: 0,
        updatedAt: 0,
        deleted: false,
      },
    ];
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-15T12:00:00-05:00'));

    hoursService = new HoursWorkedService(
      {
        createQueryBuilder: () => ({
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          getMany: jest.fn(async () => hoursRows.filter((r) => !r.deleted)),
        }),
      } as any,
      { findOne: jest.fn(async () => site) } as any,
    );

    manager = {
      getRepository: (entity: unknown) => {
        if (entity === HoursWorked) {
          return {
            createQueryBuilder: () => ({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              getOne: jest.fn(async () => null),
            }),
            create: (row: HoursWorked) => row,
            save: async (row: HoursWorked) => {
              hoursRows.push(row);
              return row;
            },
          };
        }
        return {};
      },
    } as unknown as EntityManager;

    kind = new HoursWorkedImportKind({ manager } as DataSource, hoursService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('reports unknown site on preview', async () => {
    jest
      .spyOn(importHelpers, 'resolveSiteByCodeOrName')
      .mockResolvedValue(null);
    const result = await kind.validate(
      [
        {
          row: 2,
          data: {
            site: 'UNKNOWN',
            period: '2026-03',
            employee_hours: '1',
            contractor_hours: '0',
          },
          errors: [],
        },
      ],
      { actorId: 'u1', teamIds: [1] },
      manager,
    );
    expect(result[0].errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ column: 'site', code: 'IMPORT_019' }),
      ]),
    );
  });

  it('creates new and updates existing rows on commit', async () => {
    jest
      .spyOn(importHelpers, 'resolveSiteByCodeOrName')
      .mockResolvedValue(site);
    jest.spyOn(hoursService, 'upsertFromImport').mockImplementation(async (_mgr, input) => {
      const existing = hoursRows.find(
        (r) => r.siteId === input.siteId && r.period === input.period,
      );
      if (!existing) {
        hoursRows.push({
          id: 'new',
          siteId: input.siteId,
          period: input.period,
          employeeHours: input.employeeHours.toFixed(2),
          contractorHours: input.contractorHours.toFixed(2),
          source: HoursWorkedSource.CSV,
          note: input.note ?? null,
          createdById: input.userId,
          updatedById: input.userId,
          createdAt: 0,
          updatedAt: 0,
          deleted: false,
        });
        return 'created';
      }
      existing.employeeHours = input.employeeHours.toFixed(2);
      existing.contractorHours = input.contractorHours.toFixed(2);
      existing.source = HoursWorkedSource.CSV;
      return 'updated';
    });

    const summary = await kind.commit(
      [
        {
          row: 3,
          data: {
            site: 'P1',
            period: '2026-03',
            employee_hours: '100',
            contractor_hours: '0',
            note: '',
          },
          errors: [],
        },
        {
          row: 4,
          data: {
            site: 'P1',
            period: '2026-02',
            employee_hours: '20',
            contractor_hours: '2',
            note: '',
          },
          errors: [],
        },
      ],
      manager,
      { id: 'u1' },
    );
    expect(summary).toEqual({ created: 1, updated: 1, unchanged: 0 });
    expect(hoursRows.find((r) => r.period === '2026-03')?.source).toBe(
      HoursWorkedSource.CSV,
    );
    expect(hoursRows.find((r) => r.period === '2026-02')?.employeeHours).toBe(
      '20.00',
    );
  });
});