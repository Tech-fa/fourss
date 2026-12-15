import { OHS_MEETING_GUIDE } from './ohs-meetings';
import { procedureForIntent } from './task-guide';

describe('OHS_MEETING_GUIDE (AC-9)', () => {
  it('matches annual safety meeting intents', () => {
    expect(procedureForIntent('schedule the annual safety meeting')).toContain(
      OHS_MEETING_GUIDE,
    );
    expect(procedureForIntent('plan an all-employee meeting')).toContain(
      OHS_MEETING_GUIDE,
    );
  });
});