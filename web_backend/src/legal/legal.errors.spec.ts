import { legalHttpError } from './legal.errors';

describe('legal.errors', () => {
  it('maps catalog keys for API responses', () => {
    const err = legalHttpError('LEGAL_001');
    expect(err.key).toBe('LEGAL_001');
    expect(err.message).toContain('jurisdiction');
  });
});