import {
  HAZARD_TYPE_NAME_BY_DIMENSION_CODE,
  STARTER_DIMENSIONS,
  STARTER_TEMPLATE_NAME,
} from './starter-template.seed';

describe('starter-template.seed (D3)', () => {
  it('defines the pulse template with eight dimensions', () => {
    expect(STARTER_TEMPLATE_NAME).toBe('Psychosocial hazards pulse');
    expect(STARTER_DIMENSIONS).toHaveLength(8);
    expect(STARTER_DIMENSIONS.map((d) => d.code)).toEqual(
      expect.arrayContaining([
        'workload',
        'working_hours',
        'harassment',
        'violence',
        'isolation',
        'job_control',
        'support',
        'role_clarity',
      ]),
    );
    for (const dim of STARTER_DIMENSIONS) {
      expect(HAZARD_TYPE_NAME_BY_DIMENSION_CODE[dim.code]).toBeDefined();
      expect(dim.questions).toHaveLength(3);
    }
  });
});