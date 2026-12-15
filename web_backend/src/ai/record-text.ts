export type RecordTextResult = {
  title: string;
  text: string;
  versionId?: string;
};

export function recordTextFromFields(
  title: string,
  fields: Array<string | null | undefined>,
): RecordTextResult {
  const parts = [title, ...fields]
    .map((value) => (value ?? '').trim())
    .filter((value) => value.length > 0);
  const text = parts.join('\n\n');
  return { title: title.trim(), text };
}