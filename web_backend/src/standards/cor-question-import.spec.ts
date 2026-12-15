import * as fs from "fs";
import * as path from "path";
import { BadRequestException } from "@nestjs/common";
import * as XLSX from "xlsx";
import { ClauseTreeImporter } from "./clause-tree-importer";
import {
  COR_QUESTION_FILE_COLUMNS,
  COR_ELEMENT_ROWS_FOR_TEMPLATE,
} from "./cor-element-points";
import {
  buildCorQuestionImportClauses,
  buildCorQuestionTemplateBuffer,
  importCorQuestions,
  parseCorQuestionFile,
  validateCorQuestionRows,
  validateCorQuestionTotals,
} from "./cor-question-import";
import { ClauseKind, ClauseScoringType } from "./standards.enums";
import { StandardVersion } from "./entities/standard-version.entity";

const fixturePath = path.join(
  __dirname,
  "seed",
  "__fixtures__",
  "cor-2020-questions.synthetic.csv",
);

async function loadFixtureCsv(): Promise<Record<string, string>[]> {
  const buffer = fs.readFileSync(fixturePath);
  return parseCorQuestionFile(buffer, "cor-2020-questions.synthetic.csv");
}

function mutateFixture(
  mutator: (rows: Record<string, string>[]) => void,
): Buffer {
  const text = fs.readFileSync(fixturePath, "utf8");
  const lines = text.trim().split("\n");
  const header = lines[0].split(",");
  const rows = lines.slice(1).map((line) => {
    const values = line.split(",");
    const row: Record<string, string> = {};
    header.forEach((key, index) => {
      row[key.trim().toLowerCase()] = values[index] ?? "";
    });
    return row;
  });
  mutator(rows);
  const out = [
    header.join(","),
    ...rows.map((row) =>
      header.map((key) => row[key.trim().toLowerCase()] ?? "").join(","),
    ),
  ].join("\n");
  return Buffer.from(out, "utf8");
}

describe("COR question import (WI-2004)", () => {
  it("builds the template XLSX with D4 headers and 20 element rows", () => {
    const buffer = buildCorQuestionTemplateBuffer();
    const workbook = XLSX.read(buffer, { type: "buffer" });
    expect(workbook.SheetNames[0]).toBe("Questions");
    const questions = XLSX.utils.sheet_to_json<string[]>(
      workbook.Sheets.Questions,
      { header: 1 },
    ) as string[][];
    expect(questions[0]).toEqual([...COR_QUESTION_FILE_COLUMNS]);
    const totals = XLSX.utils.sheet_to_json<string[]>(
      workbook.Sheets["Element totals"],
      { header: 1 },
    ) as string[][];
    expect(totals.length).toBe(21);
    expect(totals.slice(1).map((row) => row[0])).toEqual(
      COR_ELEMENT_ROWS_FOR_TEMPLATE.map((row) => row.number),
    );
  });

  it("accepts the synthetic fixture and maps questions with licensed text", async () => {
    const raw = await loadFixtureCsv();
    const { rows, errors } = validateCorQuestionRows(raw);
    expect(errors).toEqual([]);
    expect(validateCorQuestionTotals(rows)).toEqual([]);
    const clauses = buildCorQuestionImportClauses(rows);
    expect(clauses).toHaveLength(17);
    for (const clause of clauses) {
      expect(clause.kind).toBe(ClauseKind.QUESTION);
      expect(clause.licensed_text).toContain("Invented audit wording");
      expect(clause.title).not.toContain("Invented audit wording");
      expect(clause.scoring?.points_possible).toBeGreaterThan(0);
    };
    const total = rows.reduce((sum, row) => sum + row.pointsPossible, 0);
    expect(total).toBe(554);
  });

  const refusalCases: { name: string; build: () => Buffer; expectKey?: string }[] = [
    {
      name: "element 6 points short",
      build: () =>
        mutateFixture((rows) => {
          const row = rows.find((item) => item.parent === "6");
          if (row) row.points_possible = "31";
          rows.push({
            number: "6.2",
            parent: "6",
            title: "Extra PPE check",
            question_text: "Second invented question for element 6.",
            points_possible: "0",
            scoring_type: "all_or_nothing",
            verification_techniques: "documentation",
            split_cells: "no",
            legislated: "no",
          });
        }),
      expectKey: "STANDARDS_015",
    },
    {
      name: "missing parent",
      build: () =>
        mutateFixture((rows) => {
          rows[0].parent = "99";
        }),
      expectKey: "STANDARDS_014",
    },
    {
      name: "verification technique photo",
      build: () =>
        mutateFixture((rows) => {
          rows[0].verification_techniques = "photo";
        }),
      expectKey: "STANDARDS_014",
    },
    {
      name: "scoring type half",
      build: () =>
        mutateFixture((rows) => {
          rows[0].scoring_type = "half";
        }),
      expectKey: "STANDARDS_014",
    },
    {
      name: "duplicate question number",
      build: () =>
        mutateFixture((rows) => {
          rows[1].number = rows[0].number;
        }),
      expectKey: "STANDARDS_014",
    },
    {
      name: "split cell with one technique",
      build: () =>
        mutateFixture((rows) => {
          const row = rows.find((item) => item.split_cells === "yes");
          if (row) row.verification_techniques = "documentation";
        }),
      expectKey: "STANDARDS_014",
    },
  ];

  it.each(refusalCases)("refuses invalid file: $name", async (testCase) => {
    const importSpy = jest
      .spyOn(ClauseTreeImporter.prototype, "importParsed")
      .mockResolvedValue({
        added: 0,
        updated: 0,
        unchanged: 0,
        missingInFile: [],
      });
    const manager = {
      getRepository: () => ({
        findOne: async () => null,
      }),
      transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(manager),
    };
    try {
      await expect(
        importCorQuestions(manager as any, testCase.build(), "broken.csv"),
      ).rejects.toMatchObject({ response: { key: testCase.expectKey } });
      expect(importSpy).not.toHaveBeenCalled();
    } finally {
      importSpy.mockRestore();
    }
  });

  it("reports upsert results on re-import", async () => {
    const importSpy = jest
      .spyOn(ClauseTreeImporter.prototype, "importParsed")
      .mockResolvedValueOnce({
        added: 17,
        updated: 0,
        unchanged: 0,
        missingInFile: [],
      })
      .mockResolvedValueOnce({
        added: 0,
        updated: 0,
        unchanged: 17,
        missingInFile: [],
      })
      .mockResolvedValueOnce({
        added: 0,
        updated: 2,
        unchanged: 15,
        missingInFile: ["6.2"],
      });
    const version: Partial<StandardVersion> = {
      key: "cor-2020",
      label: "COR",
      year: 2020,
      status: "current",
    };
    const manager = {
      getRepository: (entity: unknown) => ({
        findOne: async () =>
          entity === StandardVersion ? version : null,
      }),
      transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(manager),
    };
    const first = await importCorQuestions(
      manager as any,
      fs.readFileSync(fixturePath),
      "cor-2020-questions.synthetic.csv",
    );
    expect(first.added).toBe(17);
    const second = await importCorQuestions(
      manager as any,
      fs.readFileSync(fixturePath),
      "cor-2020-questions.synthetic.csv",
    );
    expect(second).toMatchObject({ added: 0, updated: 0, unchanged: 17 });
    const moved = mutateFixture((fixtureRows) => {
      const row = fixtureRows.find((item) => item.parent === "6");
      if (!row) return;
      row.number = "6.1";
      row.points_possible = "31";
      fixtureRows.push({
        ...row,
        number: "6.2",
        title: "Second PPE check",
        points_possible: "1",
      });
    });
    const removedSecond = mutateFixture((fixtureRows) => {
      const base = fixtureRows.find((item) => item.parent === "6");
      if (!base) return;
      base.number = "6.1";
      base.points_possible = "32";
    });
    const third = await importCorQuestions(
      manager as any,
      removedSecond,
      "removed-second.csv",
    );
    expect(third.updated).toBe(2);
    expect(third.missingInFile).toEqual(["6.2"]);
    expect(importSpy).toHaveBeenCalledTimes(3);
    importSpy.mockRestore();
    void moved;
  });
});