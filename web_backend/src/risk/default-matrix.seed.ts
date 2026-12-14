/** WI-2001 D14 default 5×5 matrix seed (AC-6). */
export const DEFAULT_MATRIX_TITLE = '5 x 5 Likelihood x Severity';

export const DEFAULT_MATRIX = {
  title: DEFAULT_MATRIX_TITLE,
  review: 'yearly' as const,
  operationThreshold: 10,
  factors: [
    {
      title: 'Likelihood',
      weight: 1,
      scales: [
        { scale: 1, scaleName: 'Rare' },
        { scale: 2, scaleName: 'Unlikely' },
        { scale: 3, scaleName: 'Possible' },
        { scale: 4, scaleName: 'Likely' },
        { scale: 5, scaleName: 'Almost certain' },
      ],
    },
    {
      title: 'Severity',
      weight: 1,
      scales: [
        { scale: 1, scaleName: 'Negligible (first aid)' },
        { scale: 2, scaleName: 'Minor (medical aid)' },
        { scale: 3, scaleName: 'Moderate (lost time)' },
        { scale: 4, scaleName: 'Major (critical injury)' },
        { scale: 5, scaleName: 'Catastrophic (fatality)' },
      ],
    },
  ],
  ranges: [
    { title: 'Low', colour: '#22c55e', min: 1, max: 4 },
    { title: 'Medium', colour: '#eab308', min: 5, max: 9 },
    { title: 'High', colour: '#f97316', min: 10, max: 16 },
    { title: 'Critical', colour: '#dc2626', min: 17, max: 25 },
  ],
};