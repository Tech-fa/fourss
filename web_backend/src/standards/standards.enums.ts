export enum ImplementationStatus {
  IN_PROGRESS = "in_progress",
  COMPLETED = "completed",
}

export enum ImplementationDocumentStatus {
  NOT_STARTED = "not_started",
  IN_PROGRESS = "in_progress",
  IMPLEMENTED = "implemented",
}

export enum RequiredDocumentKind {
  MAINTAIN = "maintain",
  RETAIN = "retain",
}

export enum ClauseKind {
  CLAUSE = "clause",
  ELEMENT = "element",
  QUESTION = "question",
}

export enum StandardVersionStatus {
  DRAFT = "draft",
  CURRENT = "current",
  SUPERSEDED = "superseded",
}

export enum DocumentedInformationKind {
  DOCUMENT = "document",
  RECORD = "record",
}

export enum ClauseScoringType {
  ALL_OR_NOTHING = "all_or_nothing",
  PARTIAL = "partial",
}

export enum VerificationTechnique {
  DOCUMENTATION = "documentation",
  INTERVIEW = "interview",
  OBSERVATION = "observation",
}

export const STANDARD_VERSION_KEYS = [
  "iso-9001-2015",
  "iso-27001-2022",
  "iso-45001-2018",
  "iso-14001-2026",
] as const;

export type StandardVersionKey = (typeof STANDARD_VERSION_KEYS)[number];