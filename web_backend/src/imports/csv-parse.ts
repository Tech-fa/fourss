import { BadRequestException } from '@nestjs/common';
import { Readable } from 'stream';
import csvParser from 'csv-parser';
import { importHttpError } from './imports.errors';

export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const IMPORT_MAX_ROWS = 2000;

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function detectDelimiter(headerLine: string): ',' | ';' {
  const semi = (headerLine.match(/;/g) || []).length;
  const comma = (headerLine.match(/,/g) || []).length;
  return semi > comma ? ';' : ',';
}

export function normalizeHeader(header: string): string {
  return header.trim().toLowerCase();
}

export type ParsedCsv = {
  headers: string[];
  rows: Record<string, string>[];
};

export async function parseCsvBuffer(
  buffer: Buffer,
  allowedColumns: string[],
): Promise<ParsedCsv> {
  if (buffer.byteLength > IMPORT_MAX_BYTES) {
    throw new BadRequestException(importHttpError('IMPORT_002'));
  }
  const text = stripBom(buffer.toString('utf8'));
  const firstNewline = text.indexOf('\n');
  const headerLine =
    firstNewline === -1 ? text.trim() : text.slice(0, firstNewline).trim();
  if (!headerLine) {
    throw new BadRequestException(importHttpError('IMPORT_006'));
  }
  const delimiter = detectDelimiter(headerLine);
  const rawHeaders = headerLine
    .split(delimiter)
    .map((h) => h.trim().replace(/^"|"$/g, ''));
  const headers = rawHeaders.map(normalizeHeader);

  validateRequiredColumns(
    headers,
    allowedColumns.map((name) => ({ name, required: true })),
  );

  const rows: Record<string, string>[] = [];
  await new Promise<void>((resolve, reject) => {
    Readable.from(buffer)
      .pipe(
        csvParser({
          separator: delimiter,
          mapHeaders: ({ header }) => normalizeHeader(header),
          mapValues: ({ value }) => (value ?? '').trim(),
        }),
      )
      .on('data', (data: Record<string, string>) => {
        const normalized: Record<string, string> = {};
        for (const col of allowedColumns) {
          const key = normalizeHeader(col);
          normalized[col] = (data[key] ?? '').trim();
        }
        const hasContent = Object.values(normalized).some((v) => v !== '');
        if (hasContent) {
          rows.push(normalized);
        }
      })
      .on('end', () => resolve())
      .on('error', reject);
  });

  if (rows.length > IMPORT_MAX_ROWS) {
    throw new BadRequestException(importHttpError('IMPORT_003'));
  }
  if (rows.length === 0) {
    throw new BadRequestException(importHttpError('IMPORT_006'));
  }
  return { headers, rows };
}

export function validateRequiredColumns(
  headers: string[],
  columns: { name: string; required: boolean }[],
): void {
  const headerSet = new Set(headers.map(normalizeHeader));
  for (const col of columns) {
    if (!col.required) {
      continue;
    }
    if (!headerSet.has(normalizeHeader(col.name))) {
      throw new BadRequestException(
        importHttpError('IMPORT_004', { params: { column: col.name } }),
      );
    }
  }
  for (const h of headers) {
    if (!h) {
      continue;
    }
    const known = columns.some((c) => normalizeHeader(c.name) === h);
    if (!known) {
      throw new BadRequestException(
        importHttpError('IMPORT_005', { params: { columns: h } }),
      );
    }
  }
}

export async function parseCsvForKind(
  buffer: Buffer,
  columns: { name: string; required: boolean }[],
): Promise<Record<string, string>[]> {
  if (buffer.byteLength > IMPORT_MAX_BYTES) {
    throw new BadRequestException(importHttpError('IMPORT_002'));
  }
  const text = stripBom(buffer.toString('utf8'));
  const firstNewline = text.indexOf('\n');
  const headerLine =
    firstNewline === -1 ? text.trim() : text.slice(0, firstNewline).trim();
  if (!headerLine) {
    throw new BadRequestException(importHttpError('IMPORT_006'));
  }
  const delimiter = detectDelimiter(headerLine);
  const rawHeaders = headerLine
    .split(delimiter)
    .map((h) => h.trim().replace(/^"|"$/g, ''));
  const headers = rawHeaders.map(normalizeHeader);
  validateRequiredColumns(headers, columns);

  const allowedNames = columns.map((c) => c.name);
  const rows: Record<string, string>[] = [];
  await new Promise<void>((resolve, reject) => {
    Readable.from(buffer)
      .pipe(
        csvParser({
          separator: delimiter,
          mapHeaders: ({ header }) => normalizeHeader(header),
          mapValues: ({ value }) => (value ?? '').trim(),
        }),
      )
      .on('data', (data: Record<string, string>) => {
        const normalized: Record<string, string> = {};
        for (const col of allowedNames) {
          const key = normalizeHeader(col);
          normalized[col] = (data[key] ?? '').trim();
        }
        const hasContent = Object.values(normalized).some((v) => v !== '');
        if (hasContent) {
          rows.push(normalized);
        }
      })
      .on('end', () => resolve())
      .on('error', reject);
  });

  if (rows.length > IMPORT_MAX_ROWS) {
    throw new BadRequestException(importHttpError('IMPORT_003'));
  }
  if (rows.length === 0) {
    throw new BadRequestException(importHttpError('IMPORT_006'));
  }
  return rows;
}

export function parseBoolean(value: string): boolean | null {
  if (!value) {
    return null;
  }
  const v = value.trim().toLowerCase();
  if (['yes', 'true', '1'].includes(v)) {
    return true;
  }
  if (['no', 'false', '0'].includes(v)) {
    return false;
  }
  return null;
}