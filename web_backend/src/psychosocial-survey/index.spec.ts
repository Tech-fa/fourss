import { computeDimensionIndex } from './index';

describe('computeDimensionIndex (D1)', () => {
  const cases: {
    name: string;
    answers: { value: number; reverse: boolean }[];
    expected: number;
  }[] = [
    {
      name: 'AC-2 example [4,5,2 reverse] -> 83.3',
      answers: [
        { value: 4, reverse: false },
        { value: 5, reverse: false },
        { value: 2, reverse: true },
      ],
      expected: 83.3,
    },
    {
      name: 'all 1 non-reverse -> 0',
      answers: [
        { value: 1, reverse: false },
        { value: 1, reverse: false },
      ],
      expected: 0,
    },
    {
      name: 'all 5 non-reverse -> 100',
      answers: [
        { value: 5, reverse: false },
        { value: 5, reverse: false },
      ],
      expected: 100,
    },
  ];

  it.each(cases)('$name', ({ answers, expected }) => {
    expect(computeDimensionIndex(answers)).toBe(expected);
  });
});