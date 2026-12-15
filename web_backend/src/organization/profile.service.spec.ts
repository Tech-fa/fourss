import { BadRequestException } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { OrganizationRiskComplexity } from './entities/organization-profile.entity';
import { ORGANIZATION_PROFILE_ID } from './organization.constants';

describe('ProfileService', () => {
  let profileRepository: {
    findOne: jest.Mock;
    save: jest.Mock;
  };
  let sitesService: { findOptions: jest.Mock };
  let service: ProfileService;

  beforeEach(() => {
    profileRepository = {
      findOne: jest.fn(async () => ({
        id: ORGANIZATION_PROFILE_ID,
        legalName: 'Acme',
        operatingName: null,
        wsibFirmNumber: null,
        wsibRateGroups: null,
        effectiveHeadcount: null,
        headcountAsOf: null,
        shifts: null,
        sector: null,
        naicsCode: null,
        riskComplexity: null,
        mainContactUserId: null,
        updatedAt: 1,
      })),
      save: jest.fn(async (row) => row),
    };
    sitesService = {
      findOptions: jest.fn(async () => [
        { id: 'site-1', name: 'Main', code: null, areas: [] },
      ]),
    };
    service = new ProfileService(
      profileRepository as any,
      sitesService as any,
    );
  });

  const validDto = {
    legalName: 'Acme Corp',
    wsibFirmNumber: '123456',
    wsibRateGroups: [{ number: '42', description: 'Group' }],
    effectiveHeadcount: 10,
    shifts: [
      {
        name: 'Day',
        startTime: '08:00',
        endTime: '16:00',
        days: ['mon', 'tue'],
        workers: 5,
      },
    ],
    riskComplexity: OrganizationRiskComplexity.MEDIUM,
  };

  it.each([
    ['non-numeric WSIB firm', { ...validDto, wsibFirmNumber: 'ABC' }],
    ['invalid rate group', { ...validDto, wsibRateGroups: [{ number: 'x', description: 'a' }] }],
    ['negative headcount', { ...validDto, effectiveHeadcount: -1 }],
    ['invalid shift time', { ...validDto, shifts: [{ ...validDto.shifts![0], startTime: '25:00' }] }],
    ['invalid risk complexity', { ...validDto, riskComplexity: 'extreme' as OrganizationRiskComplexity }],
  ])('refuses %s', async (_label, dto) => {
    expect(() => service.validateProfileDto(dto as any)).toThrow(BadRequestException);
  });

  it('saves a valid profile and returns active sites', async () => {
    const result = await service.updateProfile(validDto, { id: 'u1' } as any);
    expect(profileRepository.save).toHaveBeenCalled();
    expect(result.legalName).toBe('Acme Corp');
    expect(result.activeSites).toEqual([
      { id: 'site-1', name: 'Main', code: null },
    ]);
  });
});