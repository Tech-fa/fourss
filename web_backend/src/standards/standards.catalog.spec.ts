import { ImplementationDocumentStatus } from "./standards.enums";
import {
  computeImplementationStatus,
  countImplemented,
  countTowardProgress,
} from "./standards.catalog";

describe("standards catalog helpers", () => {
  it("marks an implementation complete only when every tracked document is implemented", () => {
    expect(
      computeImplementationStatus([
        { status: ImplementationDocumentStatus.IMPLEMENTED },
        { status: ImplementationDocumentStatus.IN_PROGRESS },
      ]),
    ).toBe("in_progress");
    expect(
      computeImplementationStatus([
        { status: ImplementationDocumentStatus.IMPLEMENTED },
        {
          status: ImplementationDocumentStatus.NOT_STARTED,
          countsTowardProgress: false,
        },
      ]),
    ).toBe("completed");
    expect(
      computeImplementationStatus([
        { status: ImplementationDocumentStatus.IMPLEMENTED },
        { status: ImplementationDocumentStatus.IMPLEMENTED },
      ]),
    ).toBe("completed");
    expect(countImplemented([
      { status: ImplementationDocumentStatus.IMPLEMENTED },
      { status: ImplementationDocumentStatus.NOT_STARTED },
    ])).toBe(1);
    expect(
      countTowardProgress([
        { countsTowardProgress: true },
        { countsTowardProgress: false },
        { countsTowardProgress: true },
      ]),
    ).toBe(2);
  });
});