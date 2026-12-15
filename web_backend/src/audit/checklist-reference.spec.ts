import { parseClauseReferences, ChecklistReferenceConverter } from "./checklist-reference";

describe("parseClauseReferences", () => {
  const cases: [string, string[]][] = [
    ["Clause 6.1.2", ["6.1.2"]],
    ["ISO 45001:2018 7.5.3; 8.1.2", ["7.5.3", "8.1.2"]],
    ["§ 9.2.", ["9.2"]],
    ["6.1.2 and 6.1.3", ["6.1.2", "6.1.3"]],
    ["Leadership", []],
    ["4.4 / A.5.1", ["4.4"]],
  ];

  it.each(cases)("parses %p", (input, expected) => {
    expect(parseClauseReferences(input)).toEqual(expected);
  });
});

describe("ChecklistReferenceConverter", () => {
  const clauseRepo = {
    find: jest.fn(),
  };
  const standardRepo = {
    findOne: jest.fn(),
  };
  const versionRepo = {
    findOne: jest.fn(),
  };
  const questionRepo = {
    createQueryBuilder: jest.fn(),
  };
  const linkRepo = {
    find: jest.fn(),
    create: jest.fn((row) => row),
    save: jest.fn(),
  };

  let converter: ChecklistReferenceConverter;

  beforeEach(() => {
    jest.clearAllMocks();
    converter = new ChecklistReferenceConverter(
      questionRepo as any,
      linkRepo as any,
      clauseRepo as any,
      standardRepo as any,
      versionRepo as any,
    );
    standardRepo.findOne.mockResolvedValue({ id: "std-1" });
    versionRepo.findOne.mockResolvedValue({ id: "ver-1" });
    clauseRepo.find.mockResolvedValue([
      { id: "c-612", number: "6.1.2" },
      { id: "c-753", number: "7.5.3" },
    ]);
    linkRepo.find.mockResolvedValue([]);
    linkRepo.save.mockResolvedValue([]);
    const qb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([
        { id: "q1", reference: "Clause 6.1.2" },
        { id: "q2", reference: "7.5.3, 99.9" },
        { id: "q3", reference: "Leadership" },
        { id: "q4", reference: "" },
      ]),
    };
    questionRepo.createQueryBuilder.mockReturnValue(qb);
  });

  it("creates links on first run and is idempotent on second", async () => {
    const first = await converter.convert();
    expect(first).toEqual({
      questionsScanned: 4,
      linksCreated: 2,
      tokensUnmatched: 1,
    });
    expect(linkRepo.save).toHaveBeenCalledTimes(1);

    linkRepo.find.mockResolvedValue([
      { questionDefinitionId: "q1", clauseId: "c-612" },
      { questionDefinitionId: "q2", clauseId: "c-753" },
    ]);
    const second = await converter.convert();
    expect(second.linksCreated).toBe(0);
    expect(linkRepo.save).toHaveBeenCalledTimes(1);
  });

  it("does nothing when no clauses are loaded", async () => {
    clauseRepo.find.mockResolvedValue([]);
    const result = await converter.convert();
    expect(result).toEqual({
      questionsScanned: 4,
      linksCreated: 0,
      tokensUnmatched: 0,
    });
    expect(linkRepo.save).not.toHaveBeenCalled();
  });
});