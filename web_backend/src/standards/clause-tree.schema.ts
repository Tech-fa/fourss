import {
  ClauseKind,
  ClauseScoringType,
  DocumentedInformationKind,
  StandardVersionStatus,
  VerificationTechnique,
} from "./standards.enums";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export type ImportDocumentedInformation = {
  key: string;
  title: string;
  kind: DocumentedInformationKind;
  description: string;
};

export type ImportClauseScoring = {
  points_possible: number;
  scoring_type?: ClauseScoringType | null;
  verification_techniques?: VerificationTechnique[];
  split_cells?: boolean;
  legislated?: boolean;
};

export type ImportClause = {
  number: string;
  title: string;
  parent_number?: string | null;
  kind: ClauseKind;
  sort_order?: number;
  guidance?: string | null;
  licensed_text?: string | null;
  documented_information?: ImportDocumentedInformation[];
  scoring?: ImportClauseScoring;
};

export type StandardImportFile = {
  standard: {
    key: string;
    name: string;
    short_name?: string;
    family?: string;
    description?: string;
  };
  version: {
    key: string;
    label: string;
    year: number;
    amendment?: string | null;
    status: StandardVersionStatus;
    source_note?: string | null;
  };
  clauses: ImportClause[];
};

const CLAUSE_KINDS = new Set(Object.values(ClauseKind));
const VERSION_STATUSES = new Set(Object.values(StandardVersionStatus));
const DOCUMENTED_KINDS = new Set(Object.values(DocumentedInformationKind));
const SCORING_TYPES = new Set(Object.values(ClauseScoringType));
const VERIFICATION = new Set(Object.values(VerificationTechnique));

export function parseStandardImportFile(raw: unknown): StandardImportFile {
  if (!raw || typeof raw !== "object") {
    throw new Error("STANDARDS_001");
  }
  const body = raw as Record<string, unknown>;
  const standard = body.standard as Record<string, unknown> | undefined;
  const version = body.version as Record<string, unknown> | undefined;
  const clauses = body.clauses;
  if (!standard?.key || !standard?.name || !version?.key || !version?.label) {
    throw new Error("STANDARDS_001");
  }
  if (!Array.isArray(clauses)) {
    throw new Error("STANDARDS_001");
  }
  const year = Number(version.year);
  if (!Number.isFinite(year)) {
    throw new Error("STANDARDS_001");
  }
  const status = String(version.status) as StandardVersionStatus;
  if (!VERSION_STATUSES.has(status)) {
    throw new Error("STANDARDS_001");
  }
  const parsedClauses: ImportClause[] = [];
  const seen = new Set<string>();
  for (const item of clauses) {
    if (!item || typeof item !== "object") {
      throw new Error("STANDARDS_001");
    }
    const row = item as Record<string, unknown>;
    const number = String(row.number ?? "").trim();
    if (!number) {
      throw new Error("STANDARDS_001");
    }
    if (seen.has(number)) {
      throw new Error(`STANDARDS_002:${number}`);
    }
    seen.add(number);
    const kind = String(row.kind ?? "") as ClauseKind;
    if (!CLAUSE_KINDS.has(kind)) {
      throw new Error(`STANDARDS_003:${number}`);
    }
    const documented = parseDocumented(row.documented_information, number);
    const scoring = parseScoring(row.scoring, number, kind);
    parsedClauses.push({
      number,
      title: String(row.title ?? "").trim() || number,
      parent_number: row.parent_number
        ? String(row.parent_number).trim()
        : null,
      kind,
      sort_order:
        row.sort_order === undefined ? undefined : Number(row.sort_order),
      guidance:
        row.guidance === undefined || row.guidance === null
          ? null
          : String(row.guidance),
      licensed_text:
        row.licensed_text === undefined || row.licensed_text === null
          ? undefined
          : String(row.licensed_text),
      documented_information: documented,
      scoring,
    });
  }
  return {
    standard: {
      key: String(standard.key).trim(),
      name: String(standard.name).trim(),
      short_name: standard.short_name
        ? String(standard.short_name).trim()
        : undefined,
      family: standard.family ? String(standard.family).trim() : undefined,
      description: standard.description
        ? String(standard.description).trim()
        : undefined,
    },
    version: {
      key: String(version.key).trim(),
      label: String(version.label).trim(),
      year,
      amendment:
        version.amendment === undefined || version.amendment === null
          ? null
          : String(version.amendment).trim(),
      status,
      source_note:
        version.source_note === undefined || version.source_note === null
          ? null
          : String(version.source_note).trim(),
    },
    clauses: parsedClauses,
  };
}

function parseDocumented(
  raw: unknown,
  clauseNumber: string,
): ImportDocumentedInformation[] | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (!Array.isArray(raw)) {
    throw new Error(`STANDARDS_004:${clauseNumber}`);
  }
  return raw.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`STANDARDS_004:${clauseNumber}`);
    }
    const row = item as Record<string, unknown>;
    const kind = String(row.kind ?? "") as DocumentedInformationKind;
    if (!DOCUMENTED_KINDS.has(kind)) {
      throw new Error(`STANDARDS_004:${clauseNumber}`);
    }
    const key = String(row.key ?? "").trim();
    if (!key) {
      throw new Error(`STANDARDS_004:${clauseNumber}`);
    }
    return {
      key,
      title: String(row.title ?? "").trim() || key,
      kind,
      description: String(row.description ?? "").trim(),
      sort_order: index,
    } as ImportDocumentedInformation & { sort_order?: number };
  });
}

function parseScoring(
  raw: unknown,
  clauseNumber: string,
  kind: ClauseKind,
): ImportClauseScoring | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (kind !== ClauseKind.QUESTION && kind !== ClauseKind.ELEMENT) {
    throw new Error(`STANDARDS_005:${clauseNumber}`);
  }
  if (!raw || typeof raw !== "object") {
    throw new Error(`STANDARDS_005:${clauseNumber}`);
  }
  const row = raw as Record<string, unknown>;
  const points = Number(row.points_possible);
  if (!Number.isFinite(points)) {
    throw new Error(`STANDARDS_005:${clauseNumber}`);
  }
  const scoringType =
    row.scoring_type === undefined || row.scoring_type === null
      ? null
      : (String(row.scoring_type) as ClauseScoringType);
  if (scoringType !== null && !SCORING_TYPES.has(scoringType)) {
    throw new Error(`STANDARDS_005:${clauseNumber}`);
  }
  let techniques: VerificationTechnique[] | undefined;
  if (row.verification_techniques !== undefined) {
    if (!Array.isArray(row.verification_techniques)) {
      throw new Error(`STANDARDS_005:${clauseNumber}`);
    }
    techniques = row.verification_techniques.map((item) => {
      const value = String(item) as VerificationTechnique;
      if (!VERIFICATION.has(value)) {
        throw new Error(`STANDARDS_005:${clauseNumber}`);
      }
      return value;
    });
  }
  return {
    points_possible: points,
    scoring_type: scoringType,
    verification_techniques: techniques,
    split_cells: Boolean(row.split_cells),
    legislated: Boolean(row.legislated),
  };
}

export function standardKeyFromVersionKey(versionKey: string): string {
  if (versionKey.startsWith("iso-9001")) return "iso-9001";
  if (versionKey.startsWith("iso-27001")) return "iso-27001";
  if (versionKey.startsWith("iso-45001")) return "iso-45001";
  if (versionKey.startsWith("iso-14001")) return "iso-14001";
  if (versionKey.startsWith("cor")) return "cor";
  const cut = versionKey.lastIndexOf("-");
  if (cut > 0) return versionKey.slice(0, cut);
  return versionKey;
}

export function parentNumberOf(number: string): string | null {
  const trimmed = number.trim();
  if (trimmed.startsWith("A.")) {
    const parts = trimmed.split(".");
    if (parts.length <= 2) return null;
    return parts.slice(0, -1).join(".");
  }
  const dot = trimmed.lastIndexOf(".");
  if (dot <= 0) return null;
  return trimmed.slice(0, dot);
}