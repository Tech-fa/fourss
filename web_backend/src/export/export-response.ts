import type { Response } from 'express';
import type { ExportFormat } from './export-format-query.dto';

const MIME: Record<ExportFormat, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
};

export function exportFilename(
  register: string,
  format: ExportFormat,
  timeZone = 'America/Toronto',
): string {
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return `${register}-${date}.${format}`;
}

export function exportResponse(
  res: Response,
  buffer: Buffer,
  filename: string,
  format: ExportFormat,
): void {
  res.setHeader('Content-Type', MIME[format]);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send(buffer);
}