import { BadRequestException } from "@nestjs/common";
import { DocumentErrorCode, documentHttpError } from "./document.errors";
import {
  DOCUMENT_VERSION_INITIAL_REASON,
  RevisionKind,
} from "./document-version.enums";

const MIN_REASON_LEN = 3;
const MAX_REASON_LEN = 2000;
const MIN_CHANGES_LEN = 3;
const MAX_CHANGES_LEN = 4000;

export type VersionChangeInput = {
  reasonForChange?: string | null;
  changes?: string | null;
  revisionKind?: RevisionKind | null;
};

export function trimVersionText(value?: string | null): string {
  return (value ?? "").trim();
}

function assertReasonWhenRequired(reason: string, required: boolean): string {
  if (!required) {
    if (!reason) {
      return DOCUMENT_VERSION_INITIAL_REASON;
    }
    if (reason.length < MIN_REASON_LEN) {
      throw new BadRequestException(documentHttpError("DOC_150"));
    }
    if (reason.length > MAX_REASON_LEN) {
      throw new BadRequestException(documentHttpError("DOC_152"));
    }
    return reason;
  }
  if (!reason || reason.length < MIN_REASON_LEN) {
    throw new BadRequestException(documentHttpError("DOC_150"));
  }
  if (reason.length > MAX_REASON_LEN) {
    throw new BadRequestException(documentHttpError("DOC_152"));
  }
  return reason;
}

function assertChangesWhenRequired(changes: string, required: boolean): string | null {
  if (!required) {
    if (!changes) {
      return null;
    }
    if (changes.length < MIN_CHANGES_LEN) {
      throw new BadRequestException(documentHttpError("DOC_151"));
    }
    if (changes.length > MAX_CHANGES_LEN) {
      throw new BadRequestException(documentHttpError("DOC_152"));
    }
    return changes;
  }
  if (!changes || changes.length < MIN_CHANGES_LEN) {
    throw new BadRequestException(documentHttpError("DOC_151"));
  }
  if (changes.length > MAX_CHANGES_LEN) {
    throw new BadRequestException(documentHttpError("DOC_152"));
  }
  return changes;
}

export function resolveRevisionKind(
  value?: RevisionKind | null,
): RevisionKind {
  return value === RevisionKind.MINOR ? RevisionKind.MINOR : RevisionKind.MAJOR;
}

/** Version 1 on document create: default reason, optional summary. */
export function resolveFirstVersionChangeMetadata(
  input: VersionChangeInput,
): {
  reasonForChange: string;
  changes: string | null;
  revisionKind: RevisionKind;
} {
  const reason = trimVersionText(input.reasonForChange);
  const changes = trimVersionText(input.changes);
  return {
    reasonForChange: assertReasonWhenRequired(reason, false),
    changes: assertChangesWhenRequired(changes, false),
    revisionKind: resolveRevisionKind(input.revisionKind),
  };
}

/** POST /documents/:id/versions — new version enters the workflow immediately. */
export function assertNewVersionChangeMetadata(
  versionNumber: number,
  input: VersionChangeInput,
): {
  reasonForChange: string;
  changes: string | null;
  revisionKind: RevisionKind;
} {
  const reason = trimVersionText(input.reasonForChange);
  const changes = trimVersionText(input.changes);
  if (versionNumber < 2) {
    return resolveFirstVersionChangeMetadata(input);
  }
  return {
    reasonForChange: assertReasonWhenRequired(reason, true),
    changes: assertChangesWhenRequired(changes, true),
    revisionKind: resolveRevisionKind(input.revisionKind),
  };
}

/**
 * First content upload on a pending version (change request or empty pending).
 * When the version already has a prefilled reason, only the summary is required.
 */
export function assertPendingVersionUploadMetadata(
  version: {
    versionNumber: number;
    reasonForChange?: string | null;
    changes?: string | null;
    revisionKind?: RevisionKind | null;
  },
  input: VersionChangeInput,
  wasEmptyBefore: boolean,
): {
  reasonForChange: string | null;
  changes: string | null;
  revisionKind: RevisionKind;
} {
  const existingReason = trimVersionText(version.reasonForChange);
  const existingChanges = trimVersionText(version.changes);
  const inputReason = trimVersionText(input.reasonForChange);
  const inputChanges = trimVersionText(input.changes);

  let reason = existingReason || inputReason;
  let changes: string | null = inputChanges || existingChanges;
  let revisionKind = resolveRevisionKind(
    input.revisionKind ?? version.revisionKind,
  );

  if (version.versionNumber < 2) {
    reason = assertReasonWhenRequired(reason, false);
    changes = assertChangesWhenRequired(changes, false);
    return { reasonForChange: reason, changes, revisionKind };
  }

  if (wasEmptyBefore) {
    if (existingReason) {
      reason = assertReasonWhenRequired(existingReason, false);
      if (inputReason) {
        reason = assertReasonWhenRequired(inputReason, true);
      }
    } else {
      reason = assertReasonWhenRequired(inputReason, true);
    }
    changes = assertChangesWhenRequired(inputChanges, true);
    return { reasonForChange: reason, changes, revisionKind };
  }

  if (inputReason) {
    reason = assertReasonWhenRequired(inputReason, true);
  } else if (reason) {
    reason = assertReasonWhenRequired(reason, false);
  }
  if (inputChanges) {
    changes = assertChangesWhenRequired(inputChanges, true);
  } else if (changes) {
    changes = assertChangesWhenRequired(changes, false);
  }
  return { reasonForChange: reason || null, changes, revisionKind };
}

export function mapVersionCreatedBy(user?: {
  id: string;
  fname?: string;
  lname?: string;
} | null) {
  if (!user?.id) {
    return undefined;
  }
  return {
    id: user.id,
    fname: user.fname ?? "",
    lname: user.lname ?? "",
    email: (user as { email?: string }).email ?? "",
  };
}

export type { DocumentErrorCode };