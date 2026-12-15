/**
 * Starter template content (D3). English question text lives here; fr/ar in dashboard locales by question code.
 */
export const STARTER_TEMPLATE_NAME = 'Psychosocial hazards pulse';

/** Maps dimension code -> hazard_types.name used when seeding (WI-2055-style codes as names). */
export const HAZARD_TYPE_NAME_BY_DIMENSION_CODE: Record<string, string> = {
  workload: 'Workload',
  working_hours: 'Working hours',
  harassment: 'Harassment',
  violence: 'Violence',
  isolation: 'Isolation',
  job_control: 'Psychosocial',
  support: 'Psychosocial',
  role_clarity: 'Psychosocial',
};

export const DEFAULT_ADVERSE_THRESHOLD = 60;

export type StarterQuestionSeed = {
  code: string;
  text: string;
  reverse: boolean;
};

export type StarterDimensionSeed = {
  code: string;
  name: string;
  hazardTypeCode: string;
  adverseThreshold: number;
  questions: StarterQuestionSeed[];
};

export const STARTER_DIMENSIONS: StarterDimensionSeed[] = [
  {
    code: 'workload',
    name: 'Workload',
    hazardTypeCode: 'workload',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'workload_q1',
        text: 'I often have more work than I can finish in my hours',
        reverse: false,
      },
      {
        code: 'workload_q2',
        text: 'I have to skip breaks to keep up',
        reverse: false,
      },
      {
        code: 'workload_q3',
        text: 'I have enough time to do my work safely',
        reverse: true,
      },
    ],
  },
  {
    code: 'working_hours',
    name: 'Working hours',
    hazardTypeCode: 'working_hours',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'working_hours_q1',
        text: 'My working hours make it hard to recover between shifts',
        reverse: false,
      },
      {
        code: 'working_hours_q2',
        text: 'I am often asked to work overtime with little notice',
        reverse: false,
      },
      {
        code: 'working_hours_q3',
        text: 'My schedule is predictable enough to plan rest',
        reverse: true,
      },
    ],
  },
  {
    code: 'harassment',
    name: 'Harassment',
    hazardTypeCode: 'harassment',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'harassment_q1',
        text: 'I have seen disrespectful behaviour go unaddressed here',
        reverse: false,
      },
      {
        code: 'harassment_q2',
        text: 'People can speak up about harassment without fear',
        reverse: true,
      },
      {
        code: 'harassment_q3',
        text: 'Harassment is taken seriously in this workplace',
        reverse: true,
      },
    ],
  },
  {
    code: 'violence',
    name: 'Violence',
    hazardTypeCode: 'violence',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'violence_q1',
        text: 'I worry about aggressive behaviour from others at work',
        reverse: false,
      },
      {
        code: 'violence_q2',
        text: 'We have clear ways to get help when someone is threatened',
        reverse: true,
      },
      {
        code: 'violence_q3',
        text: 'Violent incidents are reported and followed up',
        reverse: true,
      },
    ],
  },
  {
    code: 'isolation',
    name: 'Isolation',
    hazardTypeCode: 'isolation',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'isolation_q1',
        text: 'I often work without enough contact with coworkers or supervision',
        reverse: false,
      },
      {
        code: 'isolation_q2',
        text: 'I feel cut off from the rest of the team',
        reverse: false,
      },
      {
        code: 'isolation_q3',
        text: 'I can reach someone quickly when I need support on the job',
        reverse: true,
      },
    ],
  },
  {
    code: 'job_control',
    name: 'Job control',
    hazardTypeCode: 'psychosocial',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'job_control_q1',
        text: 'I have little say in how I do my work',
        reverse: false,
      },
      {
        code: 'job_control_q2',
        text: 'Changes that affect my work are decided without my input',
        reverse: false,
      },
      {
        code: 'job_control_q3',
        text: 'I can influence priorities in my own work',
        reverse: true,
      },
    ],
  },
  {
    code: 'support',
    name: 'Support',
    hazardTypeCode: 'psychosocial',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'support_q1',
        text: 'My supervisor supports me when work is difficult',
        reverse: true,
      },
      {
        code: 'support_q2',
        text: 'I feel on my own when problems come up',
        reverse: false,
      },
      {
        code: 'support_q3',
        text: 'Coworkers help each other when someone is under pressure',
        reverse: true,
      },
    ],
  },
  {
    code: 'role_clarity',
    name: 'Role clarity',
    hazardTypeCode: 'psychosocial',
    adverseThreshold: DEFAULT_ADVERSE_THRESHOLD,
    questions: [
      {
        code: 'role_clarity_q1',
        text: 'My role and responsibilities are unclear',
        reverse: false,
      },
      {
        code: 'role_clarity_q2',
        text: 'I get conflicting instructions about what to do',
        reverse: false,
      },
      {
        code: 'role_clarity_q3',
        text: 'I know what is expected of me at work',
        reverse: true,
      },
    ],
  },
];