import { BadRequestException } from "@nestjs/common";
import { Readable } from "stream";
import csvParser from "csv-parser";
import * as XLSX from "xlsx";
import { EntityManager } from "typeorm";
import { ClauseTreeImporter } from "./clause-tree-importer";
import { ImportClause, StandardImportFile } from "./clause-tree.schema";
import { Clause } from "./entities/clause.entity";
import { StandardVersion } from "./entities/standard-version.entity";
import {
  COR_ELEMENT_POINTS,
  COR_ELEMENT_ROWS_FOR_TEMPLATE,
  COR_GRAND_TOTAL,
  COR_PARENT_NUMBERS,
  COR_ROLLUP_PARENTS,
  loadedPointsForCorParent,
  COR_QUESTION_FILE_COLUMNS,
  COR_QUESTION_MAX_BYTES,
  COR_QUESTION_MAX_ROWS,
  type CorParentNumber,
} from "./cor-element-points";
import {
  ClauseKind,
  ClauseScoringType,
  StandardVersionStatus,
  VerificationTechnique,
} from "./standards.enums";
import { standardsLibraryHttpError } from "./standards.errors";

export type CorImportRowError = {
  row: number;
  column: string;
  reason: string;
};

export type CorElementTotalRow = {
  number: string;
  expected: number;
  loaded: number;
};

export type CorQuestionImportResult = {
  added: number;
  updated: number;
  unchanged: number;
  missingInFile: string[];
  elementTotals: CorElementTotalRow[];
  grandTotal: { expected: number; loaded: number };
};

type ParsedRow = {
  rowNumber: number;
  number: string;
  parent: string;
  title: string;
  questionText: string;
  pointsPossible: number;
  scoringType: ClauseScoringType;
  verificationTechniques: VerificationTechnique[];
  splitCells: boolean;
  legislated: boolean;
};

const PARENT_SET = new Set<string>(COR_PARENT_NUMBERS);
const SCORING_TYPES = new Set<string>(Object.values(ClauseScoringType));
const TECHNIQUES = new Set<string>(Object.values(VerificationTechnique));

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeYesNo(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (normalized === "yes") return true;
  if (normalized === "no") return false;
  throw new Error("invalid");
}

export function buildCorQuestionTemplateBuffer(): Buffer {
  const workbook = XLSX.utils.book_new();
  const questionsSheet = XLSX.utils.aoa_to_sheet([
    [...COR_QUESTION_FILE_COLUMNS],
  ]);
  XLSX.utils.book_append_sheet(workbook, questionsSheet, "Questions");
  const totalsSheet = XLSX.utils.aoa_to_sheet([
    ["number", "title", "points_possible"],
    ...COR_ELEMENT_ROWS_FOR_TEMPLATE.map((row) => [
      row.number,
      row.title,
      row.points,
    ]),
  ]);
  XLSX.utils.book_append_sheet(workbook, totalsSheet, "Element totals");
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export async function parseCorQuestionFile(
  buffer: Buffer,
  filename: string,
): Promise<Record<string, string>[]> {
  if (buffer.byteLength > COR_QUESTION_MAX_BYTES) {
    throw new BadRequestException(
      standardsLibraryHttpError("STANDARDS_012"),
    );
  }
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv")) {
    return parseCsvBuffer(buffer);
  }
  if (lower.endsWith(".xlsx")) {
    return parseXlsxBuffer(buffer);
  }
  throw new BadRequestException(standardsLibraryHttpError("STANDARDS_013"));
}

async function parseCsvBuffer(buffer: Buffer): Promise<Record<string, string>[]> {
  const rows: Record<string, string>[] = [];
  await new Promise<void>((resolve, reject) => {
    Readable.from(buffer)
      .pipe(csvParser({ mapHeaders: ({ header }) => normalizeHeader(header) }))
      .on("data", (row) => rows.push(row))
      .on("end", () => resolve())
      .on("error", (error) => reject(error));
  });
  return rows;
}

function parseXlsxBuffer(buffer: Buffer): Record<string, string>[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new BadRequestException(standardsLibraryHttpError("STANDARDS_001"));
  }
  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
    header: 1,
    defval: "",
  }) as string[][];
  if (!matrix.length) return [];
  const headerRow = matrix[0].map((cell) => normalizeHeader(String(cell)));
  const dataRows: Record<string, string>[] = [];
  for (let index = 1; index < matrix.length; index += 1) {
    const cells = matrix[index];
    if (!cells.some((cell) => String(cell).trim())) continue;
    const row: Record<string, string> = {};
    headerRow.forEach((key, col) => {
      if (!key) return;
      row[key] = String(cells[col] ?? "").trim();
    });
    dataRows.push(row);
  }
  return dataRows;
}

export function validateCorQuestionRows(
  rawRows: Record<string, string>[],
): { rows: ParsedRow[]; errors: CorImportRowError[] } {
  if (rawRows.length > COR_QUESTION_MAX_ROWS) {
    throw new BadRequestException(standardsLibraryHttpError("STANDARDS_016"));
  }
  const errors: CorImportRowError[] = [];
  const rows: ParsedRow[] = [];
  const seenNumbers = new Set<string>();

  for (let index = 0; index < rawRows.length; index += 1) {
    const raw = rawRows[index];
    const rowNumber = index + 2;
    for (const col of COR_QUESTION_FILE_COLUMNS) {
      if (raw[col] === undefined) {
        errors.push({
          row: rowNumber,
          column: col,
          reason: "Column is missing from the header row",
        });
      }
    }
    if (errors.some((error) => error.row === rowNumber)) continue;

    const number = String(raw.number ?? "").trim();
    const parent = String(raw.parent ?? "").trim();
    if (!number) {
      errors.push({ row: rowNumber, column: "number", reason: "Required" });
      continue;
    }
    if (seenNumbers.has(number)) {
      errors.push({
        row: rowNumber,
        column: "number",
        reason: "Duplicate question number",
      });
      continue;
    }
    seenNumbers.add(number);

    if (!PARENT_SET.has(parent)) {
      errors.push({
        row: rowNumber,
        column: "parent",
        reason: "Parent must be a COR 2020 element or sub-element",
      });
      continue;
    }
    if (!number.startsWith(`${parent}.`)) {
      errors.push({
        row: rowNumber,
        column: "number",
        reason: "Number must start with parent followed by '.'",
      });
      continue;
    }

    const scoringRaw = String(raw.scoring_type ?? "").trim().toLowerCase();
    if (!SCORING_TYPES.has(scoringRaw)) {
      errors.push({
        row: rowNumber,
        column: "scoring_type",
        reason: "Use all_or_nothing or partial",
      });
      continue;
    }

    const techniquesRaw = String(raw.verification_techniques ?? "").trim();
    const techniqueParts = techniquesRaw
      .split(";")
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean);
    if (techniqueParts.length === 0 || techniqueParts.length > 2) {
      errors.push({
        row: rowNumber,
        column: "verification_techniques",
        reason: "Provide one or two of documentation, interview, observation",
      });
      continue;
    }
    const techniques: VerificationTechnique[] = [];
    let techniqueError = false;
    for (const part of techniqueParts) {
      if (!TECHNIQUES.has(part)) {
        errors.push({
          row: rowNumber,
          column: "verification_techniques",
          reason: `Unknown technique ${part}`,
        });
        techniqueError = true;
        break;
      }
      techniques.push(part as VerificationTechnique);
    }
    if (techniqueError) continue;

    let splitCells: boolean;
    let legislated: boolean;
    try {
      splitCells = normalizeYesNo(String(raw.split_cells ?? ""));
      legislated = normalizeYesNo(String(raw.legislated ?? ""));
    } catch {
      errors.push({
        row: rowNumber,
        column: "split_cells",
        reason: "Use yes or no",
      });
      continue;
    }
    if (splitCells && techniques.length !== 2) {
      errors.push({
        row: rowNumber,
        column: "split_cells",
        reason: "Split cells requires exactly two verification techniques",
      });
      continue;
    }

    const points = Number(raw.points_possible);
    if (!Number.isFinite(points) || points < 0) {
      errors.push({
        row: rowNumber,
        column: "points_possible",
        reason: "Must be a non-negative number",
      });
      continue;
    }

    const questionText = String(raw.question_text ?? "").trim();
    if (!questionText) {
      errors.push({
        row: rowNumber,
        column: "question_text",
        reason: "Required",
      });
      continue;
    }

    const titleRaw = String(raw.title ?? "").trim();
    rows.push({
      rowNumber,
      number,
      parent,
      title: titleRaw || `Question ${number}`,
      questionText,
      pointsPossible: points,
      scoringType: scoringRaw as ClauseScoringType,
      verificationTechniques: techniques,
      splitCells,
      legislated,
    });
  }

  return { rows, errors };
}

export function validateCorQuestionTotals(
  rows: ParsedRow[],
): CorImportRowError[] {
  const loadedByParent = new Map<string, number>();
  for (const row of rows) {
    loadedByParent.set(
      row.parent,
      (loadedByParent.get(row.parent) ?? 0) + row.pointsPossible,
    );
  }
  const errors: CorImportRowError[] = [];
  for (const parent of COR_PARENT_NUMBERS) {
    const expected = COR_ELEMENT_POINTS[parent as CorParentNumber];
    const loaded = loadedPointsForCorParent(
      parent as CorParentNumber,
      loadedByParent,
    );
    if (COR_ROLLUP_PARENTS[parent]) {
      const direct = loadedByParent.get(parent) ?? 0;
      if (direct !== 0) {
        errors.push({
          row: 0,
          column: "element",
          reason: `Element ${parent} loads questions on sub-elements only`,
        });
      }
    }
    if (loaded !== expected) {
      errors.push({
        row: 0,
        column: "element",
        reason: `Element ${parent} expected ${expected} loaded ${loaded}`,
      });
    }
  }
  const grandLoaded = rows.reduce((sum, row) => sum + row.pointsPossible, 0);
  if (grandLoaded !== COR_GRAND_TOTAL) {
    errors.push({
      row: 0,
      column: "total",
      reason: `Grand total expected ${COR_GRAND_TOTAL} loaded ${grandLoaded}`,
    });
  }
  return errors;
}

function throwImportErrors(errors: CorImportRowError[]): never {
  const first = errors[0];
  if (first.column === "element" || first.column === "total") {
    const match = first.reason.match(
      /Element ([\d.]+) expected (\d+) loaded (\d+)/,
    );
    if (match) {
      throw new BadRequestException(
        standardsLibraryHttpError("STANDARDS_015", {
          params: {
            element: match[1],
            expected: match[2],
            loaded: match[3],
          },
          message: first.reason,
        }),
      );
    }
  }
  throw new BadRequestException(
    standardsLibraryHttpError("STANDARDS_014", {
      params: {
        row: String(first.row),
        column: first.column,
        reason: first.reason,
      },
      message: first.reason,
    }),
  );
}

export function buildCorQuestionImportClauses(rows: ParsedRow[]): ImportClause[] {
  return rows.map((row, index) => ({
    number: row.number,
    parent_number: row.parent,
    title: row.title,
    kind: ClauseKind.QUESTION,
    sort_order: index + 1,
    licensed_text: row.questionText,
    scoring: {
      points_possible: row.pointsPossible,
      scoring_type: row.scoringType,
      verification_techniques: row.verificationTechniques,
      split_cells: row.splitCells,
      legislated: row.legislated,
    },
  }));
}

export function corElementTotalsFromRows(rows: ParsedRow[]): CorElementTotalRow[] {
  const loadedByParent = new Map<string, number>();
  for (const row of rows) {
    loadedByParent.set(
      row.parent,
      (loadedByParent.get(row.parent) ?? 0) + row.pointsPossible,
    );
  }
  return COR_PARENT_NUMBERS.map((number) => ({
    number,
    expected: COR_ELEMENT_POINTS[number as CorParentNumber],
    loaded: loadedPointsForCorParent(
      number as CorParentNumber,
      loadedByParent,
    ),
  }));
}

export async function importCorQuestions(
  manager: EntityManager,
  buffer: Buffer,
  filename: string,
): Promise<CorQuestionImportResult> {
  const rawRows = await parseCorQuestionFile(buffer, filename);
  const { rows, errors: rowErrors } = validateCorQuestionRows(rawRows);
  if (rowErrors.length) throwImportErrors(rowErrors);
  const totalErrors = validateCorQuestionTotals(rows);
  if (totalErrors.length) throwImportErrors(totalErrors);

  const version = await manager.getRepository(StandardVersion).findOne({
    where: { key: "cor-2020", deleted: false },
  });
  if (!version) {
    throw new BadRequestException(standardsLibraryHttpError("STANDARDS_007"));
  }

  const file: StandardImportFile = {
    standard: {
      key: "cor",
      name: "IHSA COR 2020",
    },
    version: {
      key: "cor-2020",
      label: version.label,
      year: version.year,
      status: version.status as StandardVersionStatus,
    },
    clauses: buildCorQuestionImportClauses(rows),
  };

  const importer = new ClauseTreeImporter(manager);
  const result = await importer.importParsed(file, { useTransaction: true });

  const grandLoaded = rows.reduce((sum, row) => sum + row.pointsPossible, 0);
  return {
    ...result,
    elementTotals: corElementTotalsFromRows(rows),
    grandTotal: { expected: COR_GRAND_TOTAL, loaded: grandLoaded },
  };
}

export async function countCorQuestionClauses(
  manager: EntityManager,
): Promise<number> {
  const version = await manager.getRepository(StandardVersion).findOne({
    where: { key: "cor-2020", deleted: false },
  });
  if (!version) return 0;
  return manager.getRepository(Clause).count({
    where: {
      standardVersionId: version.id,
      kind: ClauseKind.QUESTION,
      deleted: false,
    },
  });
}