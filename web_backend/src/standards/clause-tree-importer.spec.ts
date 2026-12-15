import * as fs from "fs";
import * as path from "path";
import { ClauseTreeImporter } from "./clause-tree-importer";
import { parseStandardImportFile } from "./clause-tree.schema";
import { ClauseKind, DocumentedInformationKind } from "./standards.enums";

const fixture = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "fixtures/sample-standard-import.json"),
    "utf8",
  ),
);

describe("clause-tree import validation", () => {
  it("accepts the sample fixture with 12 clauses across three levels", () => {
    const parsed = parseStandardImportFile(fixture);
    expect(parsed.clauses).toHaveLength(12);
    expect(parsed.clauses.find((row) => row.number === "6.1.2")?.parent_number).toBe(
      "6.1",
    );
    const scored = parsed.clauses.filter((row) => row.scoring);
    expect(scored.length).toBe(2);
  });

  it("refuses four invalid parse shapes", () => {
    const cases = [
      {
        name: "duplicate number",
        body: {
          ...fixture,
          clauses: [
            ...fixture.clauses,
            { ...fixture.clauses[0] },
          ],
        },
      },
      {
        name: "unknown kind",
        body: {
          ...fixture,
          clauses: [
            {
              number: "Z",
              title: "Bad",
              kind: "section",
            },
          ],
        },
      },
      {
        name: "bad documented kind",
        body: {
          ...fixture,
          clauses: [
            {
              number: "Z",
              title: "Bad",
              kind: ClauseKind.CLAUSE,
              documented_information: [
                {
                  key: "x",
                  title: "X",
                  kind: "file",
                  description: "",
                },
              ],
            },
          ],
        },
      },
      {
        name: "scoring on clause kind",
        body: {
          ...fixture,
          clauses: [
            {
              number: "Z",
              title: "Bad",
              kind: ClauseKind.CLAUSE,
              scoring: { points_possible: 1 },
            },
          ],
        },
      },
    ];
    for (const item of cases) {
      expect(() => parseStandardImportFile(item.body)).toThrow();
    }
  });

  it("refuses a clause whose parent is missing from the file", async () => {
    const manager = {
      transaction: async (fn: (tx: unknown) => Promise<unknown>) =>
        fn(manager),
      getRepository: () => ({
        findOne: async () => null,
        find: async () => [],
        exist: async () => false,
        save: async (row: unknown) => row,
        create: (row: unknown) => row,
        update: async () => undefined,
      }),
    };
    const importer = new ClauseTreeImporter(manager as any);
    await expect(
      importer.importFromObject({
        ...fixture,
        standard: { ...fixture.standard, key: "orphan-std" },
        version: {
          ...fixture.version,
          key: "orphan-std-1",
          label: "Orphan",
        },
        clauses: [
          {
            number: "99.1",
            title: "Orphan",
            parent_number: "99",
            kind: ClauseKind.CLAUSE,
          },
        ],
      }),
    ).rejects.toThrow();
  });

  it("maps documented information kinds", () => {
    const parsed = parseStandardImportFile(fixture);
    const record = parsed.clauses
      .flatMap((row) => row.documented_information ?? [])
      .find((row) => row.key === "hazard-log");
    expect(record?.kind).toBe(DocumentedInformationKind.RECORD);
  });
});