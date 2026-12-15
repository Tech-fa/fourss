import { psyError, psyForbidden, psyNotFound } from './psychosocial-survey.errors';

describe('psychosocial-survey.errors', () => {
  it('builds HTTP exceptions with PSY codes', () => {
    expect(psyError('PSY_005').getStatus()).toBe(400);
    expect(psyNotFound('PSY_001').getStatus()).toBe(404);
    expect(psyForbidden('PSY_012').getStatus()).toBe(403);
  });
});