import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  addCalendarDays,
  DEFAULT_TIME_ZONE,
  startOfLocalDay,
} from '../util/deadline';
import { EVIDENCE_RECORD_CONTRACTOR } from '../evidence/evidence-record-types';
import { ContractorStatus } from './entities/contractor.entity';
import { ContractorsService } from './contractors.service';
import { UploadPolicy } from '../common/upload-policy';
import { CONTRACTOR_EXPORT_COLUMNS } from './contractors-export.columns';
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

describe('ContractorsService', () => {
  const tz = DEFAULT_TIME_ZONE;
  const today = startOfLocalDay(Date.now(), tz);

  let contractorRepository: any;
  let contactRepository: any;
  let siteLinkRepository: any;
  let fileRepository: any;
  let sitesService: any;
  let fileService: any;
  let evidenceLinkService: any;
  let service: ContractorsService;

  const baseContractor = {
    id: 'c1',
    name: 'Acme',
    deleted: false,
    status: ContractorStatus.ACTIVE,
    ownerId: 'o1',
    owner: { id: 'o1', fname: 'A', lname: 'B' },
    createdById: 'u1',
    createdAt: 1,
    updatedAt: 1,
    wsibClearanceValidFrom: null,
    wsibClearanceExpiresOn: addCalendarDays(today, 10, tz),
    insuranceExpiresOn: addCalendarDays(today, -1, tz),
    corExpiresOn: null,
    contacts: [],
    siteLinks: [],
  };

  beforeEach(() => {
    contractorRepository = {
      createQueryBuilder: jest.fn(() => ({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getCount: jest.fn(async () => 1),
        getMany: jest.fn(async () => [baseContractor]),
        getOne: jest.fn(async () => null),
      })),
      findOne: jest.fn(async ({ where }: any) => {
        if (where.deleted) return null;
        if (where.id) {
          return {
            ...baseContractor,
            id: where.id,
            name: where.id === 'c1' ? 'Acme' : 'New Co',
            contacts: baseContractor.contacts,
            siteLinks: baseContractor.siteLinks,
          };
        }
        return null;
      }),
      create: jest.fn((row) => row),
      save: jest.fn(async (row) => row),
      update: jest.fn(async () => undefined),
    };
    contactRepository = {
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn(async () => null),
      })),
      findOne: jest.fn(),
      create: jest.fn((row) => row),
      save: jest.fn(async (row) => row),
    };
    siteLinkRepository = {
      delete: jest.fn(async () => undefined),
      save: jest.fn(async (rows) => rows),
      create: jest.fn((row) => row),
    };
    fileRepository = {
      findOne: jest.fn(async () => ({ id: 'file-1', fileUrl: 'stored' })),
    };
    sitesService = {
      assertSiteLink: jest.fn(async () => undefined),
    };
    fileService = {
      uploadFile: jest.fn(),
    };
    evidenceLinkService = {
      applyRules: jest.fn(async () => undefined),
    };
    service = new ContractorsService(
      contractorRepository,
      contactRepository,
      siteLinkRepository,
      fileRepository,
      sitesService,
      fileService,
      evidenceLinkService,
    );
  });

  it('computes expired and expiring WSIB after bigint string values from MySQL are coerced', async () => {
    const expiredWsib = epochMillisTransformer.from!(
      String(addCalendarDays(today, -1, tz)),
    )!;
    const expiringWsib = epochMillisTransformer.from!(
      String(addCalendarDays(today, 12, tz)),
    )!;
    contractorRepository.findOne.mockResolvedValue({
      ...baseContractor,
      wsibClearanceExpiresOn: expiredWsib,
      insuranceExpiresOn: expiringWsib,
      contacts: [],
      siteLinks: [],
    });
    const proSeal = await service.findOne('c1');
    expect(proSeal.wsibCertificateStatus).toBe('expired');
    expect(proSeal.insuranceCertificateStatus).toBe('expiring');
  });

  it('computes expiring, expired and missing certificate statuses (AC-2)', async () => {
    contractorRepository.findOne.mockResolvedValue({
      ...baseContractor,
      contacts: [],
      siteLinks: [],
    });
    const detail = await service.findOne('c1');
    expect(detail.wsibCertificateStatus).toBe('expiring');
    expect(detail.insuranceCertificateStatus).toBe('expired');
    expect(detail.corCertificateStatus).toBe('missing');
    expect(
      service.matchesCertificateStatusFilter(
        baseContractor as any,
        'expired',
        today,
      ),
    ).toBe(true);
  });

  it('refuses duplicate company name (AC-2)', async () => {
    contractorRepository.createQueryBuilder.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => ({ id: 'other' })),
    });
    await expect(
      service.create({ name: 'Acme', ownerId: 'o1' }, 'u1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses wsib expiry before valid-from (AC-2)', async () => {
    contractorRepository.createQueryBuilder.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => null),
    });
    await expect(
      service.create(
        {
          name: 'New Co',
          ownerId: 'o1',
          wsibClearanceValidFrom: addCalendarDays(today, 5, tz),
          wsibClearanceExpiresOn: today,
        },
        'u1',
      ),
    ).rejects.toMatchObject({ response: { key: 'CONTRACTOR_003' } });
  });

  it('creates contact, sets sites and applies evidence on create (AC-3, AC-4)', async () => {
    contractorRepository.createQueryBuilder.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => null),
    });
    contractorRepository.findOne.mockImplementation(async ({ where }: any) => {
      if (where?.id && where.id !== 'c1') {
        return {
          ...baseContractor,
          id: where.id,
          name: 'New Co',
          contacts: [
          {
            id: 'cc1',
            name: 'Pat',
            role: null,
            email: null,
            phone: null,
            isPrimary: true,
            deleted: false,
            createdAt: 1,
            updatedAt: 1,
          },
        ],
          siteLinks: [{ site: { id: 's1', name: 'Site 1', deleted: false } }],
        };
      }
      if (where?.id === 'c1') {
        return {
          ...baseContractor,
          contacts: [
            {
              id: 'cc1',
              name: 'Pat',
              role: null,
              email: null,
              phone: null,
              isPrimary: true,
              deleted: false,
              createdAt: 1,
              updatedAt: 1,
            },
          ],
          siteLinks: [{ site: { id: 's1', name: 'Site 1', deleted: false } }],
        };
      }
      return null;
    });
    const created = await service.create({ name: 'New Co', ownerId: 'o1' }, 'u1');
    expect(evidenceLinkService.applyRules).toHaveBeenCalledWith(
      EVIDENCE_RECORD_CONTRACTOR,
      created.id,
      'u1',
    );
    await service.createContact('c1', { name: 'Pat', isPrimary: true });
    const withSites = await service.setSites('c1', { siteIds: ['s1'] });
    expect(withSites.sites?.length).toBe(1);
    expect(CONTRACTOR_EXPORT_COLUMNS.map((c) => c.key)).toEqual(
      expect.arrayContaining([
        'name',
        'wsibStatus',
        'insuranceStatus',
        'prequalificationResult',
        'primaryContact',
      ]),
    );
  });

  it('refuses executable upload via policy (AC-3)', async () => {
    const spy = jest
      .spyOn(UploadPolicy, 'check')
      .mockRejectedValue(new BadRequestException({ key: 'UPLOAD_002' }));
    fileService.uploadFile.mockImplementation(async (file: any) => {
      await UploadPolicy.check({
        originalName: file.originalname,
        declaredMime: file.mimetype,
        bytes: file.buffer,
      });
      return 'url';
    });
    await expect(
      service.uploadCertificateFile('c1', 'wsib', {
        buffer: Buffer.from('MZ'),
        originalname: 'evil.exe',
        mimetype: 'application/octet-stream',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    spy.mockRestore();
  });

  it('refuses second primary contact (AC-3)', async () => {
    contactRepository.createQueryBuilder.mockReturnValue({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => ({ id: 'existing' })),
    });
    await expect(
      service.createContact('c1', { name: 'Other', isPrimary: true }),
    ).rejects.toMatchObject({ response: { key: 'CONTRACTOR_005' } });
  });

  it('throws when contractor missing', async () => {
    contractorRepository.findOne.mockResolvedValue(null);
    await expect(service.findOne('x')).rejects.toBeInstanceOf(NotFoundException);
  });
});