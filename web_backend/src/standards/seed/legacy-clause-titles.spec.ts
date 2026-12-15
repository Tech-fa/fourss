import * as fs from "fs";
import * as path from "path";
import { legacyClauseTitle, LEGACY_CLAUSE_TITLES } from "./legacy-clause-titles";

describe("legacy-clause-titles", () => {
  it("has non-empty titles for every clause in the legacy import JSON", () => {
    const jsonPath = path.join(
      __dirname,
      "../../migrations/data/1795000000001-legacy-standards.json",
    );
    const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as
      | { clauses: { number: string; title: string }[] }[]
      | { entries: { clauses: { number: string; title: string }[] }[] };
    const entries = Array.isArray(raw) ? raw : raw.entries;
    const numbers = new Set<string>();
    for (const entry of entries) {
      for (const clause of entry.clauses) {
        numbers.add(clause.number);
        expect(clause.title.trim().length).toBeGreaterThan(0);
      }
    }
    for (const number of numbers) {
      const title = legacyClauseTitle(number, "Fallback title");
      expect(title.length).toBeGreaterThan(0);
    }
    expect(Object.keys(LEGACY_CLAUSE_TITLES).length).toBeGreaterThan(0);
  });
});