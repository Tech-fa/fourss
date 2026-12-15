import { esc } from './esc';
import { formatTorontoNow } from '../export-datetime';

export type BaseLayoutInput = {
  title: string;
  contentHtml: string;
  locale: string;
  dir: 'ltr' | 'rtl';
  generatedBy: string;
  organizationName: string;
  generatedAtLabel: string;
  generatedByLabel: string;
  pageFooterLabel: string;
  timeZone?: string;
};

export function renderBaseLayout(input: BaseLayoutInput): string {
  const generatedAt = formatTorontoNow(input.locale, input.timeZone);
  return `<!DOCTYPE html>
<html lang="${esc(input.locale)}" dir="${esc(input.dir)}">
<head>
  <meta charset="utf-8" />
  <title>${esc(input.title)}</title>
  <style>
    body { font-family: 'Noto Sans', Arial, sans-serif; font-size: 11pt; color: #111; margin: 0; }
    header.report-header { border-bottom: 1px solid #ccc; padding-bottom: 8px; margin-bottom: 16px; }
    header.report-header h1 { font-size: 16pt; margin: 0 0 4px; }
    .meta { font-size: 9pt; color: #444; }
    table.data { width: 100%; border-collapse: collapse; margin: 12px 0; }
    table.data th, table.data td { border: 1px solid #ccc; padding: 6px 8px; text-align: start; vertical-align: top; }
    table.data th { background: #f3f4f6; }
    section { margin-bottom: 16px; }
    section h2 { font-size: 12pt; margin: 0 0 8px; }
  </style>
</head>
<body>
  <header class="report-header" data-generated-at="${esc(generatedAt)}" data-generated-by="${esc(input.generatedBy)}">
    <h1>${esc(input.title)}</h1>
    <div class="meta">${esc(input.organizationName)}</div>
    <div class="meta">${esc(input.generatedAtLabel)}: ${esc(generatedAt)}</div>
    <div class="meta">${esc(input.generatedByLabel)}: ${esc(input.generatedBy)}</div>
  </header>
  <main>
    ${input.contentHtml}
  </main>
</body>
</html>`;
}

export function puppeteerFooterTemplate(pageFooterLabel: string): string {
  return `<div style="font-size:9px;width:100%;text-align:center;padding:0 15mm;">
    <span>${esc(pageFooterLabel)} </span>
    <span class="pageNumber"></span> / <span class="totalPages"></span>
  </div>`;
}