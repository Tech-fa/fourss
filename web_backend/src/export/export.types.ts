export type ExportCellType =
  | 'string'
  | 'number'
  | 'date'
  | 'datetime'
  | 'boolean'
  | 'enum';

export type ExportColumn<T> = {
  key: string;
  header: string;
  type: ExportCellType;
  enumPrefix?: string;
  width?: number;
  value?: (row: T) => unknown;
};

export type XlsxExportOptions = {
  locale: string;
  timeZone?: string;
  sheetName: string;
  title?: string;
};

export type PdfTemplateContext = {
  t: (key: string, args?: Record<string, unknown>) => string;
  locale: string;
  dir: 'ltr' | 'rtl';
  formatDate: (value: unknown) => string;
  formatDateTime: (value: unknown) => string;
};

export type PdfTemplate<T> = {
  name: string;
  titleKey: string;
  render: (data: T, ctx: PdfTemplateContext) => string;
  tableRowCount?: (data: T) => number;
};

export type PdfExportOptions = {
  locale: string;
  timeZone?: string;
  generatedBy: string;
  tableRowCount?: number;
};

export const XLSX_MAX_ROWS = 50_000;
export const PDF_MAX_TABLE_ROWS = 2_000;
export const PDF_RENDER_TIMEOUT_MS = 60_000;
export const PDF_MAX_CONCURRENT_PAGES = 2;