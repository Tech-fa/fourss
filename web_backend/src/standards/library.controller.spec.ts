import "reflect-metadata";
import { LibraryController } from "./library.controller";
import {
  standardLibraryPermission,
  standardsPermission,
} from "../permissions/permissions";

const ALLOWED = new Set([
  standardsPermission.subject,
  standardLibraryPermission.subject,
]);

function handlers(controller: typeof LibraryController): string[] {
  return Object.getOwnPropertyNames(controller.prototype).filter(
    (name) =>
      name !== "constructor" &&
      typeof (controller.prototype as Record<string, unknown>)[name] ===
        "function",
  );
}

describe("LibraryController metadata", () => {
  it("declares hasPermission on every route handler", () => {
    const missing: string[] = [];
    const unknown: string[] = [];
    for (const name of handlers(LibraryController)) {
      const handler = (LibraryController.prototype as Record<string, unknown>)[
        name
      ] as object;
      const meta = Reflect.getMetadata("hasPermission", handler) as
        | { subject?: string; actions?: string[] }
        | undefined;
      if (!meta?.subject || !meta.actions?.length) {
        missing.push(name);
        continue;
      }
      if (!ALLOWED.has(meta.subject)) {
        unknown.push(`${name}:${meta.subject}`);
      }
    }
    expect(missing).toEqual([]);
    expect(unknown).toEqual([]);
  });
});