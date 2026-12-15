import type { ImportRowResult } from './endpoints'

export type ImportPreviewLine =
    | {
          kind: 'error'
          row: number
          column: string
          code: string
      }
    | {
          kind: 'ok'
          row: number
      }

/** Error lines first (by row number), then clean rows. One table line per error. */
export function buildPreviewLines(rows: ImportRowResult[]): ImportPreviewLine[] {
    const withErrors = rows.filter((r) => r.errors.length > 0)
    const clean = rows.filter((r) => r.errors.length === 0)
    withErrors.sort((a, b) => a.row - b.row)
    clean.sort((a, b) => a.row - b.row)

    const lines: ImportPreviewLine[] = []
    for (const row of withErrors) {
        for (const err of row.errors) {
            lines.push({
                kind: 'error',
                row: row.row,
                column: err.column,
                code: err.code
            })
        }
    }
    for (const row of clean) {
        lines.push({ kind: 'ok', row: row.row })
    }
    return lines
}

export function previewHasErrorsFirst(rows: ImportRowResult[]): boolean {
    const lines = buildPreviewLines(rows)
    const firstError = lines.findIndex((l) => l.kind === 'error')
    const firstOk = lines.findIndex((l) => l.kind === 'ok')
    if (firstError === -1) return true
    if (firstOk === -1) return true
    return firstError < firstOk
}