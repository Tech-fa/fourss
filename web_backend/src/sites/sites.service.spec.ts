import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SitesService } from './sites.service';
import { Site, SiteType } from './entities/site.entity';
import { SiteArea } from './entities/site-area.entity';
import { shouldTrackEntity } from '../history/track-changes.decorator';
import { DEFAULT_TIME_ZONE } from '../util/deadline';

function buildService() {
  const siteRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(async (row: Site) => row),
    create: jest.fn((row: Site) => row),
    createQueryBuilder: jest.fn(),
    count: jest.fn(),
  };
  const siteAreaRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(async (row: SiteArea) => row),
    create: jest.fn((row: SiteArea) => row),
    createQueryBuilder: jest.fn(),
  };
  const userRepository = { count: jest.fn(async () => 0) };
  const service = new SitesService(
    siteRepository as any,
    siteAreaRepository as any,
    userRepository as any,
  );
  return { service, siteRepository, siteAreaRepository, userRepository };
}

describe('SitesService', () => {
  it('tracks Site and SiteArea changes', () => {
    expect(shouldTrackEntity(Site)).toBe(true);
    expect(shouldTrackEntity(SiteArea)).toBe(true);
  });

  it('defaults missing site time zone to America/Toronto', async () => {
    const { service, siteRepository } = buildService();
    siteRepository.findOne.mockResolvedValue(null);
    await expect(service.resolveTimeZone('missing')).resolves.toBe(
      DEFAULT_TIME_ZONE,
    );
  });

  it('rejects invalid time zones on create (AC-2)', async () => {
    const { service, siteRepository } = buildService();
    siteRepository.createQueryBuilder.mockReturnValue({
      where: () => ({
        andWhere: () => ({ getOne: async () => null }),
      }),
    });
    await expect(
      service.create(
        {
          name: 'Plant',
          type: SiteType.PLANT,
          timeZone: 'Mars/Base',
        } as any,
        { id: 'u1' },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('stores America/Toronto when time zone omitted (AC-2)', async () => {
    const { service, siteRepository } = buildService();
    siteRepository.createQueryBuilder.mockReturnValue({
      where: () => ({
        andWhere: () => ({ getOne: async () => null }),
      }),
    });
    siteRepository.create.mockImplementation((row) => row);
    await service.create(
      { name: 'HQ', type: SiteType.OFFICE } as any,
      { id: 'u1' },
    );
    expect(siteRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ timeZone: DEFAULT_TIME_ZONE }),
    );
  });

  describe('assertSiteLink', () => {
    const activeSite: Site = {
      id: 's1',
      name: 'S1',
      code: null,
      type: SiteType.OFFICE,
      addressLine1: null,
      addressLine2: null,
      city: null,
      province: 'ON',
      postalCode: null,
      country: 'CA',
      timeZone: DEFAULT_TIME_ZONE,
      activeFrom: null,
      activeTo: null,
      ownerUserId: null,
      isMainOffice: false,
      createdById: 'u1',
      createdAt: 0,
      updatedAt: 0,
      deleted: false,
    };

    it('refuses area without site', async () => {
      const { service } = buildService();
      await expect(service.assertSiteLink(null, 'a1')).rejects.toMatchObject({
        response: { key: 'SITE_011' },
      });
    });

    it('refuses mismatched site and area', async () => {
      const { service, siteRepository, siteAreaRepository } = buildService();
      siteRepository.findOne.mockResolvedValue(activeSite);
      siteAreaRepository.findOne.mockResolvedValue({
        id: 'a2',
        siteId: 's2',
        deleted: false,
        active: true,
      });
      await expect(service.assertSiteLink('s1', 'a2')).rejects.toMatchObject({
        response: { key: 'SITE_009' },
      });
    });

    it('accepts matching active site and area', async () => {
      const { service, siteRepository, siteAreaRepository } = buildService();
      siteRepository.findOne.mockResolvedValue(activeSite);
      siteAreaRepository.findOne.mockResolvedValue({
        id: 'a1',
        siteId: 's1',
        deleted: false,
        active: true,
      });
      await expect(service.assertSiteLink('s1', 'a1')).resolves.toBeUndefined();
    });
  });

  it('refuses delete when users have primary site (AC-4)', async () => {
    const { service, siteRepository, userRepository } = buildService();
    siteRepository.findOne.mockResolvedValue({
      id: 's1',
      deleted: false,
    });
    userRepository.count.mockResolvedValue(2);
    await expect(service.remove('s1')).rejects.toMatchObject({
      response: { key: 'SITE_013' },
    });
  });

  it('rejects duplicate area names within a site (AC-4)', async () => {
    const { service, siteRepository, siteAreaRepository } = buildService();
    siteRepository.findOne.mockResolvedValue({
      id: 's1',
      deleted: false,
    });
    siteAreaRepository.createQueryBuilder.mockReturnValue({
      where: () => ({
        andWhere: () => ({
          andWhere: () => ({
            getOne: async () => ({ id: 'existing' }),
          }),
        }),
      }),
    });
    await expect(
      service.createArea('s1', { name: 'Dock' } as any),
    ).rejects.toMatchObject({ response: { key: 'SITE_012' } });
  });

  it('throws SITE_001 when site missing on findOne', async () => {
    const { service, siteRepository } = buildService();
    siteRepository.findOne.mockResolvedValue(null);
    await expect(service.findOne('x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});