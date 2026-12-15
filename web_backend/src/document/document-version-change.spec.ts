import { BadRequestException } from "@nestjs/common";
import {
  assertNewVersionChangeMetadata,
  assertPendingVersionUploadMetadata,
  resolveFirstVersionChangeMetadata,
} from "./document-version-change";
import { RevisionKind } from "./document-version.enums";

function errorKey(error: unknown): string | undefined {
  if (!(error instanceof BadRequestException)) {
    return undefined;
  }
  const body = error.getResponse() as { key?: string };
  return body?.key;
}

function expectDocError(fn: () => void, key: string) {
  try {
    fn();
    fail("expected BadRequestException");
  } catch (error) {
    expect(errorKey(error)).toBe(key);
  }
}

describe("document version change metadata", () => {
  it("defaults version 1 reason to Initial issue", () => {
    const resolved = resolveFirstVersionChangeMetadata({});
    expect(resolved.reasonForChange).toBe("Initial issue");
    expect(resolved.changes).toBeNull();
    expect(resolved.revisionKind).toBe(RevisionKind.MAJOR);
  });

  describe("createNewVersion validation (v2+)", () => {
    it("refuses missing reason, summary, and overlong reason", () => {
      expectDocError(
        () => assertNewVersionChangeMetadata(2, { changes: "Summary here" }),
        "DOC_150",
      );
      expectDocError(
        () => assertNewVersionChangeMetadata(2, { reasonForChange: "Because" }),
        "DOC_151",
      );
      expectDocError(
        () =>
          assertNewVersionChangeMetadata(2, {
            reasonForChange: "x".repeat(2001),
            changes: "Summary here",
          }),
        "DOC_152",
      );
    });

    it("stores reason, summary and minor kind for version 3", () => {
      const resolved = assertNewVersionChangeMetadata(3, {
        reasonForChange: "Regulatory update",
        changes: "Updated section 4",
        revisionKind: RevisionKind.MINOR,
      });
      expect(resolved).toEqual({
        reasonForChange: "Regulatory update",
        changes: "Updated section 4",
        revisionKind: RevisionKind.MINOR,
      });
    });
  });

  describe("change request first upload", () => {
    it("refuses missing summary and accepts prefilled reason", () => {
      const pending = {
        versionNumber: 2,
        reasonForChange: "Legislation changed",
        changes: "",
        revisionKind: RevisionKind.MAJOR,
      };
      expectDocError(
        () => assertPendingVersionUploadMetadata(pending, {}, true),
        "DOC_151",
      );

      const accepted = assertPendingVersionUploadMetadata(
        pending,
        { changes: "Section 4 rewritten" },
        true,
      );
      expect(accepted.reasonForChange).toBe("Legislation changed");
      expect(accepted.changes).toBe("Section 4 rewritten");
    });
  });
});