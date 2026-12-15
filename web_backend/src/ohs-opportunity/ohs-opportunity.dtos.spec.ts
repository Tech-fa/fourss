import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateOhsOpportunityDto } from './dtos';
import { OhsOpportunityBenefitLevel } from './entities/ohs-opportunity.entity';

describe('OhsOpportunity DTO validation (AC-2)', () => {
  const valid = {
    title: 'Improve ergonomics',
    benefit: 'Less strain',
    benefitLevel: OhsOpportunityBenefitLevel.MEDIUM,
    ownerId: 'owner-1',
    teamId: 1,
  };

  it('refuses empty title and invalid benefit level', async () => {
    const emptyTitle = plainToInstance(CreateOhsOpportunityDto, {
      ...valid,
      title: '',
    });
    expect((await validate(emptyTitle)).some((e) => e.property === 'title')).toBe(
      true,
    );

    const badLevel = plainToInstance(CreateOhsOpportunityDto, {
      ...valid,
      benefitLevel: 'critical',
    });
    expect(
      (await validate(badLevel)).some((e) => e.property === 'benefitLevel'),
    ).toBe(true);
  });
});