/** IHSA COR 2020 element and sub-element point totals (WI-2004 D3). */
export const COR_PARENT_NUMBERS = [
  "1",
  "1.1",
  "1.2",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "8.1",
  "8.2",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "14.1",
  "14.2",
] as const;

export type CorParentNumber = (typeof COR_PARENT_NUMBERS)[number];

export const COR_ELEMENT_POINTS: Record<CorParentNumber, number> = {
  "1": 37,
  "1.1": 26,
  "1.2": 11,
  "2": 52,
  "3": 39,
  "4": 26,
  "5": 18,
  "6": 32,
  "7": 29,
  "8": 66,
  "8.1": 42,
  "8.2": 24,
  "9": 37,
  "10": 39,
  "11": 55,
  "12": 25,
  "13": 23,
  "14": 76,
  "14.1": 53,
  "14.2": 23,
};

export const COR_GRAND_TOTAL = 554;

/** Elements whose audit points are rolled up from sub-elements in question imports. */
export const COR_ROLLUP_PARENTS: Record<string, CorParentNumber[]> = {
  "1": ["1.1", "1.2"],
  "8": ["8.1", "8.2"],
  "14": ["14.1", "14.2"],
};

export function loadedPointsForCorParent(
  parent: CorParentNumber,
  loadedByParent: Map<string, number>,
): number {
  const children = COR_ROLLUP_PARENTS[parent];
  if (children) {
    return children.reduce((sum, child) => sum + (loadedByParent.get(child) ?? 0), 0);
  }
  return loadedByParent.get(parent) ?? 0;
}

export const COR_ELEMENT_ROWS_FOR_TEMPLATE: {
  number: CorParentNumber;
  title: string;
  points: number;
}[] = [
  { number: "1", title: "Health & Safety Policy and Document & Record Control", points: 37 },
  { number: "1.1", title: "Health & Safety Policy", points: 26 },
  { number: "1.2", title: "Document & Record Control", points: 11 },
  { number: "2", title: "Hazard Assessment, Analysis & Control", points: 52 },
  { number: "3", title: "Controls", points: 39 },
  { number: "4", title: "Procurement & Contractor Management", points: 26 },
  { number: "5", title: "Company Rules", points: 18 },
  { number: "6", title: "Personal Protective Equipment", points: 32 },
  { number: "7", title: "Preventative Maintenance", points: 29 },
  { number: "8", title: "Training & Communication", points: 66 },
  { number: "8.1", title: "Training", points: 42 },
  { number: "8.2", title: "Communication", points: 24 },
  { number: "9", title: "Workplace Inspections", points: 37 },
  { number: "10", title: "Investigations & Reporting", points: 39 },
  { number: "11", title: "Emergency Preparedness", points: 55 },
  { number: "12", title: "Statistics & Records", points: 25 },
  { number: "13", title: "Legislation & Other Requirements", points: 23 },
  { number: "14", title: "Management Review & Management of Change", points: 76 },
  { number: "14.1", title: "Management Review", points: 53 },
  { number: "14.2", title: "Management of Change", points: 23 },
];

export const COR_QUESTION_FILE_COLUMNS = [
  "number",
  "parent",
  "title",
  "question_text",
  "points_possible",
  "scoring_type",
  "verification_techniques",
  "split_cells",
  "legislated",
] as const;

export const COR_QUESTION_MAX_BYTES = 2 * 1024 * 1024;
export const COR_QUESTION_MAX_ROWS = 1000;