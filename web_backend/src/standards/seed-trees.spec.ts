import * as fs from "fs";
import * as path from "path";
import { parseStandardImportFile } from "./clause-tree.schema";
import {
  COR_ELEMENT_POINTS,
  COR_GRAND_TOTAL,
  COR_PARENT_NUMBERS,
} from "./cor-element-points";

const D2_ORDER = [
  "4",
  "4.1",
  "4.2",
  "4.3",
  "4.4",
  "5",
  "5.1",
  "5.2",
  "5.3",
  "5.4",
  "6",
  "6.1",
  "6.1.1",
  "6.1.2",
  "6.1.2.1",
  "6.1.2.2",
  "6.1.2.3",
  "6.1.3",
  "6.1.4",
  "6.2",
  "6.2.1",
  "6.2.2",
  "7",
  "7.1",
  "7.2",
  "7.3",
  "7.4",
  "7.4.1",
  "7.4.2",
  "7.4.3",
  "7.5",
  "7.5.1",
  "7.5.2",
  "7.5.3",
  "8",
  "8.1",
  "8.1.1",
  "8.1.2",
  "8.1.3",
  "8.1.4",
  "8.1.4.1",
  "8.1.4.2",
  "8.1.4.3",
  "8.2",
  "9",
  "9.1",
  "9.1.1",
  "9.1.2",
  "9.2",
  "9.2.1",
  "9.2.2",
  "9.3",
  "10",
  "10.1",
  "10.2",
  "10.3",
];

const D5_DOCUMENTED: Record<string, string> = {
  "4.3": "ohs-scope",
  "5.2": "ohs-policy",
  "5.3": "roles-responsibilities",
  "6.1.1": "risks-and-opportunities",
  "6.1.2.2": "risk-assessment-methodology",
  "6.1.3": "legal-other-requirements",
  "6.2": "ohs-objectives",
  "8.1.1": "operational-planning-control",
  "8.2": "emergency-preparedness",
  "7.2": "competence",
  "7.4": "communications",
  "9.1.1": "monitoring-results",
  "9.1.2": "compliance-evaluation",
  "9.2": "internal-audit",
  "9.3": "management-review",
  "10.2": "incidents-nonconformities",
  "10.3": "continual-improvement",
};

const seedDir = path.join(__dirname, "seed");

describe("built-in standard seed trees (WI-2004)", () => {
  const iso = parseStandardImportFile(
    JSON.parse(
      fs.readFileSync(path.join(seedDir, "iso-45001-2018.tree.json"), "utf8"),
    ),
  );
  const cor = parseStandardImportFile(
    JSON.parse(fs.readFileSync(path.join(seedDir, "cor-2020.tree.json"), "utf8")),
  );

  it("ISO 45001 seed matches D2 clauses, guidance and documented information", () => {
    expect(iso.clauses.map((row) => row.number)).toEqual(D2_ORDER);
    for (const clause of iso.clauses) {
      expect(clause.title.length).toBeGreaterThan(0);
      expect((clause.guidance ?? "").length).toBeGreaterThan(0);
      expect((clause.guidance ?? "").length).toBeLessThanOrEqual(400);
    }
    expect(iso.clauses.find((row) => row.number === "4.1")?.guidance).toMatch(
      /climate change/i,
    );
    expect(iso.clauses.find((row) => row.number === "4.2")?.guidance).toMatch(
      /climate change/i,
    );
    for (const [clauseNumber, key] of Object.entries(D5_DOCUMENTED)) {
      const clause = iso.clauses.find((row) => row.number === clauseNumber);
      expect(
        clause?.documented_information?.some((item) => item.key === key),
      ).toBe(true);
    }
    expect(Object.keys(D5_DOCUMENTED)).toHaveLength(17);
  });

  it("COR 2020 seed matches D3 elements, sub-elements and 554 points", () => {
    const elements = cor.clauses.filter((row) => row.kind === "element");
    const roots = elements.filter((row) => !row.parent_number);
    expect(roots.map((row) => row.number)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "11",
      "12",
      "13",
      "14",
    ]);
    for (const number of ["1.1", "1.2", "8.1", "8.2", "14.1", "14.2"]) {
      const row = cor.clauses.find((clause) => clause.number === number);
      expect(row).toBeDefined();
      expect(row?.scoring?.points_possible).toBe(
        COR_ELEMENT_POINTS[number as keyof typeof COR_ELEMENT_POINTS],
      );
    }
    const subTotals = new Map<string, number>();
    for (const row of elements) {
      if (!row.parent_number) continue;
      subTotals.set(
        row.parent_number,
        (subTotals.get(row.parent_number) ?? 0) +
          (row.scoring?.points_possible ?? 0),
      );
    }
    for (const parent of ["1", "8", "14"]) {
      const parentRow = elements.find((row) => row.number === parent);
      expect(subTotals.get(parent)).toBe(parentRow?.scoring?.points_possible);
    }
    const total = elements
      .filter((row) => !row.parent_number)
      .reduce((sum, row) => sum + (row.scoring?.points_possible ?? 0), 0);
    expect(total).toBe(COR_GRAND_TOTAL);
    expect(COR_PARENT_NUMBERS).toHaveLength(20);
  });
});