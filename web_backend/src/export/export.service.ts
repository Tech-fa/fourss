import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import * as XLSX from 'xlsx';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { withPdfPage } from './chromium';
import { exportHttpError } from './export.errors';
import {
  formatTorontoDate,
  formatTorontoDateTime,
  torontoCalendarDate,
} from './export-datetime';
import {
  puppeteerFooterTemplate,
  renderBaseLayout,
} from './templates/base-layout';
import type {
  ExportColumn,
  PdfExportOptions,
  PdfTemplate,
  PdfTemplateContext,
  XlsxExportOptions,
} from './export.types';
import {
  PDF_MAX_TABLE_ROWS,
  XLSX_MAX_ROWS,
} from './export.types';

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name);

  constructor(private readonly i18n: I18nService) {}

  translateExports(
    key: string,
    locale: string,
    args?: Record<string, unknown>,
  ): string {
    const lang = resolveLocale(locale);
    const fullKey = key.startsWith('exports.') ? key : `exports.${key}`;
    return String(this.i18n.translate(fullKey, { lang, args }));
  }

  assertXlsxRowCount(rows: number): void {
    if (rows > XLSX_MAX_ROWS) {
      throw new BadRequestException(exportHttpError('EXPORT_001'));
    }
  }

  assertPdfTableRowCount(rows: number): void {
    if (rows > PDF_MAX_TABLE_ROWS) {
      throw new BadRequestException(exportHttpError('EXPORT_001'));
    }
  }

  private cellValue<T>(
    row: T,
    col: ExportColumn<T>,
    locale: string,
    timeZone: string,
  ): string | number | boolean | Date | null {
    const raw =
      col.value !== undefined ? col.value(row) : (row as Record<string, unknown>)[col.key];
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    switch (col.type) {
      case 'number': {
        const n = Number(raw);
        return Number.isFinite(n) ? n : null;
      }
      case 'date':
        return torontoCalendarDate(raw, timeZone);
      case 'datetime': {
        const d = raw instanceof Date ? raw : new Date(Number(raw) || String(raw));
        return Number.isNaN(d.getTime()) ? null : d;
      }
      case 'boolean':
        return this.translateExports(
          `booleans.${raw === true || raw === 'true' ? 'yes' : 'no'}`,
          locale,
        );
      case 'enum': {
        const prefix = col.enumPrefix ?? 'enums';
        return this.translateExports(`${prefix}.${String(raw)}`, locale);
      }
      default:
        return String(raw);
    }
  }

  async xlsx<T>(
    columns: ExportColumn<T>[],
    rows: T[],
    options: XlsxExportOptions,
  ): Promise<Buffer> {
    this.assertXlsxRowCount(rows.length);
    const locale = resolveLocale(options.locale);
    const timeZone = options.timeZone ?? 'America/Toronto';
    const header = columns.map((c) =>
      this.translateExports(c.header, locale),
    );
    const dataRows = rows.map((row) =>
      columns.map((col) => this.cellValue(row, col, locale, timeZone)),
    );
    const aoa = [header, ...dataRows];
    const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    const freeze = {
      xSplit: 0,
      ySplit: 1,
      topLeftCell: 'A2',
      activeCell: 'A2',
      state: 'frozen',
    };
    ws['!freeze'] = freeze;
    ws['!views'] = [freeze];
    ws['!autofilter'] = { ref: XLSX.utils.encode_range(range) };
    ws['!cols'] = columns.map((c) => ({ wch: c.width ?? 16 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      options.sheetName.slice(0, 31) || 'Sheet1',
    );
    return XLSX.write(wb, {
      type: 'buffer',
      bookType: 'xlsx',
      cellStyles: true,
    }) as Buffer;
  }

  buildPdfContext(locale: string, timeZone = 'America/Toronto'): PdfTemplateContext {
    const lang = resolveLocale(locale);
    const dir: 'ltr' | 'rtl' = lang === 'ar' ? 'rtl' : 'ltr';
    const t = (key: string, args?: Record<string, unknown>) =>
      this.translateExports(key, lang, args);
    return {
      t,
      locale: lang,
      dir,
      formatDate: (v) => formatTorontoDate(v, lang, timeZone),
      formatDateTime: (v) => formatTorontoDateTime(v, lang, timeZone),
    };
  }

  async pdf<T>(
    template: PdfTemplate<T>,
    data: T,
    options: PdfExportOptions,
  ): Promise<Buffer> {
    const locale = resolveLocale(options.locale);
    const timeZone = options.timeZone ?? 'America/Toronto';
    const tableRows =
      options.tableRowCount ??
      template.tableRowCount?.(data) ??
      0;
    this.assertPdfTableRowCount(tableRows);
    const ctx = this.buildPdfContext(locale, timeZone);
    const contentHtml = template.render(data, ctx);
    const title = ctx.t(template.titleKey);
    const html = renderBaseLayout({
      title,
      contentHtml,
      locale,
      dir: ctx.dir,
      generatedBy: options.generatedBy,
      organizationName: ctx.t('layout.organizationPlaceholder'),
      generatedAtLabel: ctx.t('layout.generatedAt'),
      generatedByLabel: ctx.t('layout.generatedBy'),
      pageFooterLabel: ctx.t('layout.page'),
      timeZone,
    });
    const footerTemplate = puppeteerFooterTemplate(ctx.t('layout.page'));
    try {
      return await withPdfPage(async (page) => {
        await page.setContent(html, { waitUntil: 'networkidle0' });
        const pdf = await page.pdf({
          format: 'A4',
          printBackground: true,
          margin: {
            top: '15mm',
            bottom: '20mm',
            left: '15mm',
            right: '15mm',
          },
          displayHeaderFooter: true,
          headerTemplate: '<div></div>',
          footerTemplate,
        });
        return Buffer.from(pdf);
      });
    } catch (error) {
      this.logger.error(`PDF export failed (${template.name})`, error);
      throw new InternalServerErrorException(
        exportHttpError('EXPORT_002', { cause: error }),
      );
    }
  }
}