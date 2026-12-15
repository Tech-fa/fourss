/** Stable ids for seeded built-in scales (migration + tests). */
export const BUILTIN_SCALE_CONFORMITY_ID = '00000000-0000-4000-8000-000000000101';
export const BUILTIN_SCALE_MATURITY_ID = '00000000-0000-4000-8000-000000000102';
export const BUILTIN_TEMPLATE_ID = '00000000-0000-4000-8000-000000000201';

export const BUILTIN_SCALE_CONFORMITY_KEY = 'conformity';
export const BUILTIN_SCALE_MATURITY_KEY = 'maturity';

export type BuiltinLevelSeed = {
  id: string;
  key: string;
  value: number;
  label: string;
  scorePercent: number | null;
  isGap: boolean;
  isNotApplicable: boolean;
  color: string;
  sortOrder: number;
};

export const BUILTIN_CONFORMITY_LEVELS: BuiltinLevelSeed[] = [
  {
    id: '00000000-0000-4000-8000-000000001101',
    key: 'conforming',
    value: 3,
    label: 'Conforming',
    scorePercent: 100,
    isGap: false,
    isNotApplicable: false,
    color: '#22c55e',
    sortOrder: 1,
  },
  {
    id: '00000000-0000-4000-8000-000000001102',
    key: 'partially_conforming',
    value: 2,
    label: 'Partially conforming',
    scorePercent: 50,
    isGap: true,
    isNotApplicable: false,
    color: '#eab308',
    sortOrder: 2,
  },
  {
    id: '00000000-0000-4000-8000-000000001103',
    key: 'nonconforming',
    value: 1,
    label: 'Nonconforming',
    scorePercent: 0,
    isGap: true,
    isNotApplicable: false,
    color: '#dc2626',
    sortOrder: 3,
  },
  {
    id: '00000000-0000-4000-8000-000000001104',
    key: 'not_applicable',
    value: 0,
    label: 'Not applicable',
    scorePercent: null,
    isGap: false,
    isNotApplicable: true,
    color: '#9ca3af',
    sortOrder: 4,
  },
];

export const BUILTIN_MATURITY_LEVELS: BuiltinLevelSeed[] = [
  {
    id: '00000000-0000-4000-8000-000000002100',
    key: 'not_addressed',
    value: 0,
    label: 'Not addressed',
    scorePercent: 0,
    isGap: true,
    isNotApplicable: false,
    color: '#dc2626',
    sortOrder: 1,
  },
  {
    id: '00000000-0000-4000-8000-000000002101',
    key: 'informal',
    value: 1,
    label: 'Informal',
    scorePercent: 25,
    isGap: true,
    isNotApplicable: false,
    color: '#f97316',
    sortOrder: 2,
  },
  {
    id: '00000000-0000-4000-8000-000000002102',
    key: 'defined',
    value: 2,
    label: 'Defined',
    scorePercent: 50,
    isGap: true,
    isNotApplicable: false,
    color: '#eab308',
    sortOrder: 3,
  },
  {
    id: '00000000-0000-4000-8000-000000002103',
    key: 'implemented',
    value: 3,
    label: 'Implemented',
    scorePercent: 75,
    isGap: false,
    isNotApplicable: false,
    color: '#84cc16',
    sortOrder: 4,
  },
  {
    id: '00000000-0000-4000-8000-000000002104',
    key: 'effective_improving',
    value: 4,
    label: 'Effective and improving',
    scorePercent: 100,
    isGap: false,
    isNotApplicable: false,
    color: '#22c55e',
    sortOrder: 5,
  },
  {
    id: '00000000-0000-4000-8000-000000002105',
    key: 'not_applicable',
    value: -1,
    label: 'Not applicable',
    scorePercent: null,
    isGap: false,
    isNotApplicable: true,
    color: '#9ca3af',
    sortOrder: 6,
  },
];