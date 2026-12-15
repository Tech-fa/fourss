import * as fs from "fs";
import * as path from "path";

const SRC_ROOT = path.join(__dirname, "..");
const FORBIDDEN = ["standards.config", "iso-27001-annex-a.documents"];

function listTsFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "migrations") continue;
      files.push(...listTsFiles(full));
    } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".spec.ts")) {
      files.push(full);
    }
  }
  return files;
}

describe("no legacy standards config imports", () => {
  it("does not import deleted standards config modules", () => {
    const violations: string[] = [];
    for (const file of listTsFiles(SRC_ROOT)) {
      const text = fs.readFileSync(file, "utf8");
      for (const token of FORBIDDEN) {
        if (text.includes(token)) {
          violations.push(`${path.relative(SRC_ROOT, file)}:${token}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("removed the legacy config source files", () => {
    for (const token of FORBIDDEN) {
      expect(fs.existsSync(path.join(__dirname, `${token}.ts`))).toBe(false);
    }
  });
});