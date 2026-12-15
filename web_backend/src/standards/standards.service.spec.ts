import { BadRequestException, NotFoundException } from "@nestjs/common";
import * as fs from "fs";
import * as path from "path";
import {
  ImplementationDocumentStatus,
  RequiredDocumentKind,
} from "./standards.enums";
import { StandardsService } from "./standards.service";

const legacyPayload = JSON.parse(
  fs.readFileSync(
    path.join(
      __dirname,
      "../migrations/data/1795000000001-legacy-standards.json",
    ),
    "utf8",
  ),
) as
  | {
      version: { key: string; label: string; year: number };
      standard: { short_name: string; family: string; description: string };
      clauses: {
        number: string;
        documented_information?: {
          key: string;
          title: string;
          kind: string;
          description: string;
        }[];
      }[];
    }[]
  | {
      entries: {
        version: { key: string; label: string; year: number };
        standard: { short_name: string; family: string; description: string };
        clauses: {
          number: string;
          documented_information?: {
            key: string;
            title: string;
            kind: string;
            description: string;
          }[];
        }[];
      }[];
    };

const legacyFiles = Array.isArray(legacyPayload)
  ? legacyPayload
  : legacyPayload.entries;

function catalogEntry(versionKey: string) {
  const file = legacyFiles.find((row) => row.version.key === versionKey);
  if (!file) return undefined;
  return {
    key: file.version.key,
    versionId: `version-${versionKey}`,
    name: file.version.label,
    shortName: file.standard.short_name,
    year: file.version.year,
    family: file.standard.family,
    description: file.standard.description,
    requiredDocuments: file.clauses.flatMap((clause) =>
      (clause.documented_information ?? []).map((doc) => ({
        key: doc.key,
        title: doc.title,
        clause: clause.number,
        kind:
          doc.kind === "record"
            ? RequiredDocumentKind.RETAIN
            : RequiredDocumentKind.MAINTAIN,
        description: doc.description,
        documentedInformationId: `${doc.key}-id`,
      })),
    ),
  };
}

describe("StandardsService", () => {
  const user = { id: "user-1", fname: "Ada", lname: "Lovelace" };
  let implementations: any[];
  let nextId: number;
  let service: StandardsService;
  let nextDocumentId: number;
  let implementationRepository: {
    find: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };
  let implementationDocumentRepository: {
    create: jest.Mock;
    save: jest.Mock;
  };
  let documentRepository: { findOne: jest.Mock; find: jest.Mock };
  let catalogService: { getStandard: jest.Mock; listStandards: jest.Mock };
  let clauseRepository: { find: jest.Mock };
  let clauseService: { applicableClauseIds: jest.Mock };

  beforeEach(() => {
    implementations = [];
    nextId = 1;
    nextDocumentId = 1000;
    implementationRepository = {
      find: jest.fn(async ({ relations } = {}) =>
        implementations.map((item) => cloneImplementation(item, relations)),
      ),
      findOne: jest.fn(async ({ where, relations } = { where: {} }) => {
        const found = implementations.find((item) =>
          where.id != null ? item.id === where.id : item.standardKey === where.standardKey,
        );
        return found ? cloneImplementation(found, relations) : null;
      }),
      create: jest.fn((value) => ({ ...value })),
      save: jest.fn(async (value) => {
        if (value.id) {
          const index = implementations.findIndex((item) => item.id === value.id);
          implementations[index] = { ...implementations[index], ...value };
          return implementations[index];
        }
        const created = {
          ...value,
          id: nextId++,
          documents: (value.documents ?? []).map((document: any, index: number) => ({
            ...document,
            id: index + 1,
            implementationId: nextId - 1,
            linkedDocument: document.linkedDocument ?? null,
          })),
          createdBy: user,
        };
        implementations.push(created);
        return created;
      }),
      update: jest.fn(async (id, partial) => {
        const index = implementations.findIndex((item) => item.id === id);
        implementations[index] = { ...implementations[index], ...partial };
      }),
      remove: jest.fn(async (value) => {
        implementations = implementations.filter((item) => item.id !== value.id);
      }),
    };
    implementationDocumentRepository = {
      create: jest.fn((value) => ({ ...value })),
      remove: jest.fn(async (value) => {
        const implementation = implementations.find((row) =>
          row.documents.some((document: any) => document.id === value.id),
        );
        implementation.documents = implementation.documents.filter(
          (document: any) => document.id !== value.id,
        );
      }),
      save: jest.fn(async (value) => {
        const values = Array.isArray(value) ? value : [value];
        const saved = values.map((item) => {
          const implementation = implementations.find(
            (row) => row.id === item.implementationId,
          );
          if (item.id) {
            const index = implementation.documents.findIndex(
              (document: any) => document.id === item.id,
            );
            implementation.documents[index] = {
              ...implementation.documents[index],
              ...item,
            };
            return implementation.documents[index];
          }
          const created = {
            ...item,
            id: nextDocumentId++,
            linkedDocument: item.linkedDocument ?? null,
          };
          implementation.documents.push(created);
          return created;
        });
        return Array.isArray(value) ? saved : saved[0];
      }),
    };
    documentRepository = {
      findOne: jest.fn(async ({ where }) => knownDocument(where.id, where.deleted)),
      find: jest.fn(async ({ where }) => {
        const raw = where?.id;
        const ids = Array.isArray(raw?.value)
          ? raw.value
          : Array.isArray(raw?._value)
            ? raw._value
            : [];
        return ids
          .map((id: string) => knownDocument(id, where.deleted))
          .filter(Boolean);
      }),
    };
    const catalogService = {
      listStandards: jest.fn(async () =>
        legacyFiles.map((file) => catalogEntry(file.version.key)!),
      ),
      getStandard: jest.fn(async (key: string) => catalogEntry(key)),
    };
    const clauseService = {
      applicableClauseIds: jest.fn(async () => new Set<string>()),
    };
    const clauseRepository = { find: jest.fn(async () => []) };
    service = new StandardsService(
      implementationRepository as any,
      implementationDocumentRepository as any,
      documentRepository as any,
      clauseRepository as any,
      catalogService as any,
      clauseService as any,
    );
  });

  it("creates an implementation with the standard's required documents", async () => {
    const created = await service.createImplementation(
      { standardKey: "iso-9001-2015" },
      user as any,
    );

    expect(created.standardName).toBe("ISO 9001:2015");
    expect(created.totalCount).toBeGreaterThan(0);
    expect(created.completedCount).toBe(0);
    expect(created.documents[0].status).toBe(
      ImplementationDocumentStatus.NOT_STARTED,
    );
  });

  it("rejects an unknown standard and a duplicate implementation", async () => {
    await expect(
      service.createImplementation({ standardKey: "iso-00000" }, user as any),
    ).rejects.toBeInstanceOf(NotFoundException);

    await service.createImplementation(
      { standardKey: "iso-14001-2026" },
      user as any,
    );
    await expect(
      service.createImplementation(
        { standardKey: "iso-14001-2026" },
        user as any,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("updates document tracking and marks the implementation complete", async () => {
    const created = await service.createImplementation(
      { standardKey: "iso-27001-2022" },
      user as any,
    );

    const first = await service.updateImplementationDocument(created.id, 1, {
      status: ImplementationDocumentStatus.IMPLEMENTED,
      linkedDocumentId: "doc-1",
    });
    expect(first.documents[0].status).toBe(
      ImplementationDocumentStatus.IMPLEMENTED,
    );
    expect(first.documents[0].linkedDocument).toEqual({
      id: "doc-1",
      title: "Quality policy",
      documentCode: "QP-1",
    });
    expect(first.documents[0].linkedDocuments).toEqual([
      first.documents[0].linkedDocument,
    ]);
    expect(first.status).toBe("in_progress");

    let current = first;
    for (const document of current.documents.slice(1)) {
      current = await service.updateImplementationDocument(created.id, document.id, {
        status: ImplementationDocumentStatus.IMPLEMENTED,
      });
    }
    expect(current.status).toBe("completed");
    expect(current.completedCount).toBe(current.totalCount);
  });

  it("adds newly required documents to an existing implementation", async () => {
    const created = await service.createImplementation(
      { standardKey: "iso-27001-2022" },
      user as any,
    );
    const stored = implementations[0];
    const removed = stored.documents.pop();
    for (const document of stored.documents) {
      document.status = ImplementationDocumentStatus.IMPLEMENTED;
    }
    stored.status = "completed";

    const loaded = await service.getImplementation(created.id);
    expect(loaded.documents.map((document) => document.documentKey)).toContain(
      removed.documentKey,
    );
    expect(
      loaded.documents.find((document) => document.documentKey === removed.documentKey)
        ?.status,
    ).toBe(ImplementationDocumentStatus.NOT_STARTED);
    expect(loaded.status).toBe("in_progress");
  });

  it("rejects a missing linked document", async () => {
    const created = await service.createImplementation(
      { standardKey: "iso-45001-2018" },
      user as any,
    );
    await expect(
      service.updateImplementationDocument(created.id, 1, {
        linkedDocumentId: "missing",
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("tracks an extra clause and links several documents", async () => {
    const created = await service.createImplementation(
      { standardKey: "iso-9001-2015" },
      user as any,
    );
    const added = await service.createImplementationDocument(created.id, {
      clause: "A.5.1",
      title: "Policies for information security",
    });
    const row = added.documents.find((document) => document.clause === "A.5.1");
    expect(row?.custom).toBe(true);
    expect(row?.title).toBe("Policies for information security");

    const linked = await service.updateImplementationDocument(created.id, row!.id, {
      linkedDocumentIds: ["doc-1", "doc-2"],
    });
    const updated = linked.documents.find((document) => document.id === row!.id);
    expect(updated?.linkedDocuments).toEqual([
      { id: "doc-1", title: "Quality policy", documentCode: "QP-1" },
      { id: "doc-2", title: "Procedure", documentCode: "PR-2" },
    ]);

    const removed = await service.deleteImplementationDocument(created.id, row!.id);
    expect(removed.documents.some((document) => document.id === row!.id)).toBe(
      false,
    );
  });
});

function knownDocument(id: string, deleted: boolean) {
  if (deleted !== false) return null;
  if (id === "doc-1") {
    return { id: "doc-1", title: "Quality policy", documentCode: "QP-1" };
  }
  if (id === "doc-2") {
    return { id: "doc-2", title: "Procedure", documentCode: "PR-2" };
  }
  return null;
}

function cloneImplementation(item: any, relations?: string[]) {
  const cloned = {
    ...item,
    documents: (item.documents ?? []).map((document: any) => ({ ...document })),
    createdBy: item.createdBy,
  };
  if (relations && !relations.includes("documents")) {
    delete cloned.documents;
  }
  return cloned;
}
