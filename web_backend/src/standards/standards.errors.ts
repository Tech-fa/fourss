import { catalogHttpError } from "../common/errors/catalog-http-error";

export const STANDARD_ERROR_MAP = {
  STANDARD_001: { message: "Standard not found" },
  STANDARD_004: { message: "Implementation already exists for this standard" },
  STANDARD_005: { message: "Implementation not found" },
  STANDARD_006: { message: "Failed to create implementation" },
  STANDARD_007: { message: "Implementation document not found" },
  STANDARD_008: { message: "Linked document not found" },
  STANDARD_009: { message: "Failed to update implementation document" },
  STANDARD_010: { message: "Failed to delete implementation" },
  STANDARD_011: { message: "Failed to add the clause or control" },
  STANDARD_012: { message: "Only an added clause or control can be removed" },
  STANDARD_031: { message: "This share link is invalid or has expired" },
  STANDARD_032: { message: "The document view could not be loaded" },
  STANDARD_033: { message: "The document view is not ready yet" },
  STANDARD_034: { message: "Failed to send the share link" },
} as const;

export const STANDARDS_LIBRARY_ERROR_MAP = {
  STANDARDS_001: { message: "The standard import file is invalid" },
  STANDARDS_002: { message: "Clause {{clause}} is duplicated in this version" },
  STANDARDS_003: { message: "Clause {{clause}} has an unknown kind" },
  STANDARDS_004: {
    message: "Clause {{clause}} has invalid documented information",
  },
  STANDARDS_005: { message: "Clause {{clause}} has invalid scoring" },
  STANDARDS_006: { message: "Clause {{clause}} is missing its parent" },
  STANDARDS_007: { message: "Standard version not found" },
  STANDARDS_008: { message: "Clause not found" },
  STANDARDS_009: {
    message: "A justification of at least 10 characters is required",
  },
  STANDARDS_010: { message: "Only one version can be current for a standard" },
  STANDARDS_011: { message: "The standard file exceeds the 5 MB limit" },
  STANDARDS_012: { message: "The COR question file exceeds the 2 MB limit" },
  STANDARDS_013: {
    message: "Upload a COR question file as CSV or XLSX with the template columns",
  },
  STANDARDS_014: {
    message: "Row {{row}}, column {{column}}: {{reason}}",
  },
  STANDARDS_015: {
    message: "Element {{element}} expected {{expected}} points, loaded {{loaded}}",
  },
  STANDARDS_016: {
    message: "The COR question file has more than 1,000 rows",
  },
} as const;

export type StandardErrorCode = keyof typeof STANDARD_ERROR_MAP;
export type StandardsLibraryErrorCode = keyof typeof STANDARDS_LIBRARY_ERROR_MAP;

export function standardHttpError(
  code: StandardErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(STANDARD_ERROR_MAP, code, options);
}

export function standardsLibraryHttpError(
  code: StandardsLibraryErrorCode,
  options?: {
    cause?: unknown;
    message?: string;
    params?: Record<string, string>;
  },
) {
  return catalogHttpError(STANDARDS_LIBRARY_ERROR_MAP, code, options);
}