const MAX_INBOX_CLIP = 120;

export function clipInboxTitle(text: string | null | undefined): string {
  const value = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!value) return '—';
  return value.length > MAX_INBOX_CLIP
    ? `${value.slice(0, MAX_INBOX_CLIP - 1)}…`
    : value;
}

export function documentDueDate(
  approvalDueDate: number | null | undefined,
  dueDate: number | null | undefined,
): number | null {
  const approval =
    approvalDueDate != null && Number(approvalDueDate) > 0
      ? Number(approvalDueDate)
      : null;
  if (approval != null) return approval;
  const due = dueDate != null && Number(dueDate) > 0 ? Number(dueDate) : null;
  return due;
}

export const INBOX_ITEM_LIMIT = 200;