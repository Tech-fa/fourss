import { BadRequestException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { ExportService } from './export.service';
import { puppeteerFooterTemplate, renderBaseLayout } from './templates/base-layout';
import type { ExportColumn, PdfTemplate } from './export.types';
import { esc } from './templates/esc';

const pdfMock = jest.fn(async () => Buffer.from('%PDF-mocked'));
jest.mock('./chromium', () => ({
  withPdfPage: jest.fn(async (fn: (page: unknown) => Promise<Buffer>) =>
    fn({
      setContent: jest.fn(async () => undefined),
      pdf: pdfMock,
    }),
  ),
}));

const FR: Record<string, string> = {
  'exports.columns.sample.string': 'Texte',
  'exports.columns.sample.number': 'Nombre',
  'exports.columns.sample.date': 'Date',
  'exports.columns.sample.datetime': 'Horodatage',
  'exports.columns.sample.boolean': 'Booléen',
  'exports.columns.sample.enum': 'Énum',
  'exports.booleans.yes': 'Oui',
  'exports.booleans.no': 'Non',
  'exports.enums.sampleStatus.ACTIVE': 'Actif',
  'exports.layout.organizationPlaceholder': 'Organisation',
  'exports.layout.generatedAt': 'Généré le',
  'exports.layout.generatedBy': 'Généré par',
  'exports.layout.page': 'Page',
  'exports.report.nc.title': 'Rapport',
};

function createService(): ExportService {
  const i18n = {
    translate: jest.fn((key: string) => FR[key] ?? key),
  };
  return new ExportService(i18n as any);
}

type SampleRow = {
  label: string;
  amount: number;
  onDate: string;
  at: string;
  active: boolean;
  status: string;
};

const sampleColumns: ExportColumn<SampleRow>[] = [
  { key: 'label', header: 'columns.sample.string', type: 'string' },
  { key: 'amount', header: 'columns.sample.number', type: 'number' },
  { key: 'onDate', header: 'columns.sample.date', type: 'date' },
  { key: 'at', header: 'columns.sample.datetime', type: 'datetime' },
  {
    key: 'active',
    header: 'columns.sample.boolean',
    type: 'boolean',
  },
  {
    key: 'status',
    header: 'columns.sample.enum',
    type: 'enum',
    enumPrefix: 'enums.sampleStatus',
  },
];

describe('ExportService.xlsx', () => {
  const service = createService();
  const rows: SampleRow[] = [
    {
      label: 'A',
      amount: 42,
      onDate: '2027-01-01T03:00:00.000Z',
      at: '2027-01-01T03:00:00.000Z',
      active: true,
      status: 'ACTIVE',
    },
    {
      label: 'B',
      amount: 0,
      onDate: '2027-01-01T03:00:00.000Z',
      at: '2027-01-01T03:00:00.000Z',
      active: false,
      status: 'ACTIVE',
    },
    {
      label: 'C',
      amount: 7,
      onDate: '2027-01-01T03:00:00.000Z',
      at: '2027-01-01T03:00:00.000Z',
      active: true,
      status: 'ACTIVE',
    },
  ];

  it('writes typed French cells with frozen header and autofilter (AC-1)', async () => {
    let builtSheet: XLSX.WorkSheet | undefined;
    const appendOriginal = XLSX.utils.book_append_sheet;
    const appendSpy = jest
      .spyOn(XLSX.utils, 'book_append_sheet')
      .mockImplementation((wb, ws, name) => {
        builtSheet = ws;
        return appendOriginal(wb, ws, name);
      });
    const buffer = await service.xlsx(sampleColumns, rows, {
      locale: 'fr',
      sheetName: 'Test',
    });
    appendSpy.mockRestore();
    expect(builtSheet?.['!freeze']?.ySplit ?? builtSheet?.['!views']?.[0]?.ySplit).toBe(
      1,
    );
    const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    expect(ws['A1'].v).toBe('Texte');
    expect(ws['B2'].t).toBe('n');
    expect(ws['B2'].v).toBe(42);
    const dateCell = ws['C2'];
    expect(dateCell.t).toBe('d');
    expect(dateCell.v).toBeInstanceOf(Date);
    expect(
      new Intl.DateTimeFormat('fr-CA', {
        timeZone: 'America/Toronto',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(dateCell.v as Date),
    ).toBe('2026-12-31');
    expect(ws['E2'].v).toBe('Oui');
    expect(ws['E3'].v).toBe('Non');
    expect(ws['F2'].v).toBe('Actif');
    expect(ws['!autofilter']?.ref).toMatch(/^A1:/);
  });

  it('enforces row limits at the boundary (AC-2)', async () => {
    const wide = Array.from({ length: 50_000 }, () => rows[0]);
    await expect(
      service.xlsx(sampleColumns, wide, { locale: 'en', sheetName: 'X' }),
    ).resolves.toBeInstanceOf(Buffer);
    const tooMany = Array.from({ length: 50_001 }, () => rows[0]);
    await expect(
      service.xlsx(sampleColumns, tooMany, { locale: 'en', sheetName: 'X' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.pdf(
        {
          name: 't',
          titleKey: 'report.nc.title',
          render: () => '',
        },
        {},
        { locale: 'en', generatedBy: 'u', tableRowCount: 2_001 },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ExportService.pdf', () => {
  const service = createService();

  it('renders escaped Arabic layout and mocked A4 PDF (AC-3)', async () => {
    const template: PdfTemplate<{ text: string }> = {
      name: 'x',
      titleKey: 'report.nc.title',
      render: (data) => `<p>${esc(data.text)}</p>`,
    };
    const html = renderBaseLayout({
      title: 'T',
      contentHtml: template.render(
        { text: '<script>alert(1)</script>' },
        service.buildPdfContext('ar'),
      ), // content escaped by template
      locale: 'ar',
      dir: 'rtl',
      generatedBy: 'Tester',
      organizationName: 'Org',
      generatedAtLabel: 'At',
      generatedByLabel: 'By',
      pageFooterLabel: 'Page',
    });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('lang="ar"');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('data-generated-by="Tester"');

    const buffer = await service.pdf(
      template,
      { text: '<script>alert(1)</script>' },
      { locale: 'ar', generatedBy: 'Tester', tableRowCount: 0 },
    );
    expect(buffer.toString('utf8')).toContain('%PDF');
    expect(pdfMock).toHaveBeenCalledWith(
      expect.objectContaining({
        format: 'A4',
        displayHeaderFooter: true,
      }),
    );
    expect(puppeteerFooterTemplate('Page')).toContain('pageNumber');
  });
});