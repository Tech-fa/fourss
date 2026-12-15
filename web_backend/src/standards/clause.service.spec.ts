import { BadRequestException } from "@nestjs/common";
import { ClauseService } from "./clause.service";
import { DocumentedInformationKind } from "./standards.enums";

describe("ClauseService", () => {
  const user = { id: "user-1" };
  let clause: any;
  let applicability: any;
  let service: ClauseService;

  beforeEach(() => {
    clause = {
      id: "clause-1",
      standardVersionId: "ver-1",
      parentId: null,
      number: "7.2",
      title: "Competence",
      kind: "clause",
      sortOrder: 1,
      depth: 0,
      guidance: null,
      licensedText: null,
      scoring: null,
      applicability: null,
      documentedInformation: [
        {
          id: "doc-info-1",
          key: "competence-records",
          title: "Competence records",
          kind: DocumentedInformationKind.RECORD,
          description: "Evidence of competence.",
          sortOrder: 0,
          deleted: false,
        },
      ],
    };
    applicability = null;
    const clauseRepository = {
      find: jest.fn(async () => [{ ...clause, applicability }]),
      findOne: jest.fn(async ({ where }) =>
        where.id === clause.id ? { ...clause, applicability } : null,
      ),
      update: jest.fn(async () => undefined),
    };
    const applicabilityRepository = {
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => {
        applicability = value;
        return value;
      }),
      update: jest.fn(async (_id, value) => {
        applicability = { ...applicability, ...value };
      }),
    };
    service = new ClauseService(
      clauseRepository as any,
      applicabilityRepository as any,
      { findOne: jest.fn() } as any,
      { findOne: jest.fn() } as any,
      { createQueryBuilder: jest.fn() } as any,
    );
  });

  it("strips licensed text from public clause output", () => {
    clause.licensedText = "LICENSED-TEXT-MARKER";
    const pub = service.toPublicClause(clause);
    expect(JSON.stringify(pub)).not.toContain("LICENSED-TEXT-MARKER");
    const priv = service.toPublicClause(clause, { includeLicensedText: true });
    expect(priv.licensedText).toBe("LICENSED-TEXT-MARKER");
  });

  it("returns documented information kinds on getClause", async () => {
    const row = await service.getClause("clause-1");
    expect(row.documentedInformation?.[0].kind).toBe("record");
  });

  it("requires a justification when marking not applicable", async () => {
    await expect(
      service.setApplicability("clause-1", false, "short", user as any),
    ).rejects.toBeInstanceOf(BadRequestException);
    await service.setApplicability(
      "clause-1",
      false,
      "No contractors are engaged at any site",
      user as any,
    );
    const ids = await service.applicableClauseIds("ver-1");
    expect(ids.has("clause-1")).toBe(false);
  });
});