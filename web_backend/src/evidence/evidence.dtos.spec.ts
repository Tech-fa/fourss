import { validate } from 'class-validator';
import { CreateEvidenceLinksDto } from './dtos';

describe('Evidence DTO validation (AC-8)', () => {
  it('refuses source ai in the request body', async () => {
    const dto = Object.assign(new CreateEvidenceLinksDto(), {
      recordType: 'risk_assessment',
      recordId: 'ra-1',
      clauseIds: ['00000000-0000-4000-8000-000000000001'],
      source: 'ai',
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'source')).toBe(true);
  });
});