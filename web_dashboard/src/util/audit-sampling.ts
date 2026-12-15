export function parseSampleRecordIds(raw: string | undefined): string[] | undefined {
    if (!raw?.trim()) return undefined
    return raw
        .split(/[\n,]+/)
        .map((line) => line.trim())
        .filter(Boolean)
}