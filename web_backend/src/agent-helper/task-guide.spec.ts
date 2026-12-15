import { CONSULTATION_GUIDE } from './consultation';
import { INSPECTION_TEMPLATE_GUIDE } from './inspection-template';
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

  it('returns INSPECTION_TEMPLATE_GUIDE for inspection template intents', () => {
    expect(procedureForIntent('build an inspection template')).toContain(
      INSPECTION_TEMPLATE_GUIDE,
    );
    expect(procedureForIntent('inspection checklists')).toContain(
      INSPECTION_TEMPLATE_GUIDE,
    );
  });
});