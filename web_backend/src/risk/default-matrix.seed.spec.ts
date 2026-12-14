import { DEFAULT_MATRIX, DEFAULT_MATRIX_TITLE } from './default-matrix.seed';

describe('default matrix seed (AC-6)', () => {
  it('matches WI-2001 D14 exactly', () => {
    expect(DEFAULT_MATRIX_TITLE).toBe('5 x 5 Likelihood x Severity');
    expect(DEFAULT_MATRIX.review).toBe('yearly');
    expect(DEFAULT_MATRIX.operationThreshold).toBe(10);
    expect(DEFAULT_MATRIX.factors).toHaveLength(2);
    expect(DEFAULT_MATRIX.factors[0].title).toBe('Likelihood');
    expect(DEFAULT_MATRIX.factors[0].weight).toBe(1);
    expect(DEFAULT_MATRIX.factors[0].scales.map((s) => s.scale)).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(DEFAULT_MATRIX.factors[1].title).toBe('Severity');
    expect(DEFAULT_MATRIX.factors[1].scales[4].scaleName).toBe(
      'Catastrophic (fatality)',
    );
    expect(DEFAULT_MATRIX.ranges).toEqual([
      { title: 'Low', colour: '#22c55e', min: 1, max: 4 },
      { title: 'Medium', colour: '#eab308', min: 5, max: 9 },
      { title: 'High', colour: '#f97316', min: 10, max: 16 },
      { title: 'Critical', colour: '#dc2626', min: 17, max: 25 },
    ]);
  });
});