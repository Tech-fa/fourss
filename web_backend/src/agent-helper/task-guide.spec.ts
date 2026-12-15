import { CONSULTATION_GUIDE } from './consultation';
import { procedureForIntent } from './task-guide';

describe('procedureForIntent', () => {
  it('returns CONSULTATION_GUIDE for consultation intents', () => {
    expect(procedureForIntent('worker participation report')).toContain(
      CONSULTATION_GUIDE,
    );
    expect(procedureForIntent('random unrelated task')).not.toContain(
      CONSULTATION_GUIDE,
    );
  });
});