import {
  ImplementationDocumentStatus,
  ImplementationStatus,
} from "./standards.enums";

export function computeImplementationStatus(
  documents: { status: ImplementationDocumentStatus; countsTowardProgress?: boolean }[],
): ImplementationStatus {
  const tracked = documents.filter((doc) => doc.countsTowardProgress !== false);
  if (
    tracked.length > 0 &&
    tracked.every(
      (document) => document.status === ImplementationDocumentStatus.IMPLEMENTED,
    )
  ) {
    return ImplementationStatus.COMPLETED;
  }
  return ImplementationStatus.IN_PROGRESS;
}

export function countImplemented(
  documents: { status: ImplementationDocumentStatus; countsTowardProgress?: boolean }[],
): number {
  return documents.filter(
    (document) =>
      document.countsTowardProgress !== false &&
      document.status === ImplementationDocumentStatus.IMPLEMENTED,
  ).length;
}

export function countTowardProgress(
  documents: { countsTowardProgress?: boolean }[],
): number {
  return documents.filter((document) => document.countsTowardProgress !== false)
    .length;
}