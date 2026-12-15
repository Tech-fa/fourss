import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import { ExportService } from '../src/export/export.service';
import { nonConformityReportTemplate } from '../src/non-conformities/templates/non-conformity-report.template';
import { esc } from '../src/export/templates/esc';
import { NON_CONFORMITY_EXPORT_COLUMNS } from '../src/non-conformities/non-conformity-export.columns';

const OUT_DIR = path.join(__dirname, '../tmp/export-smoke');

async function main(): Promise<void> {
  const i18n = {
    translate: (key: string) => key.replace(/^exports\./, ''),
  };
  const exportService = new ExportService(i18n as any);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const xlsxBuffer = await exportService.xlsx(
    NON_CONFORMITY_EXPORT_COLUMNS,
    [
      {
        name: 'NC-SMOKE',
        problemStatement: 'Smoke test',
        teamName: 'Team',
        typeName: 'Type',
        categoryName: 'Cat',
        riskLevelName: 'Major',
        status: 'OPEN',
        dateReported: Date.now(),
        dueDate: Date.now(),
        responsibleName: 'Owner',
        representativeName: 'Rep',
        needsInvestigation: true,
        immediateActionsOpen: 1,
        correctiveActionsOpen: 0,
        createdAt: Date.now(),
      },
    ],
    { locale: 'en', sheetName: 'Non-conformities' },
  );
  const xlsxPath = path.join(OUT_DIR, 'smoke.xlsx');
  fs.writeFileSync(xlsxPath, xlsxBuffer);
  XLSX.readFile(xlsxPath);

  const smokePdfTemplate = {
    ...nonConformityReportTemplate,
    render: (data: Parameters<typeof nonConformityReportTemplate.render>[0], ctx: Parameters<typeof nonConformityReportTemplate.render>[1]) =>
      `${nonConformityReportTemplate.render(data, ctx)}<p>${esc('عينة باللغة العربية')}</p>`,
  };
  const pdfBuffer = await exportService.pdf(
    smokePdfTemplate,
    {
      problemStatement: 'Smoke',
      investigationSummary: 'عينة باللغة العربية',
      rootCauses: ['Cause'],
      immediateActions: [],
      correctiveActions: [],
    },
    {
      locale: 'ar',
      generatedBy: 'export-smoke',
      tableRowCount: 0,
    },
  );
  const pdfPath = path.join(OUT_DIR, 'smoke.pdf');
  fs.writeFileSync(pdfPath, pdfBuffer);
  const head = fs.readFileSync(pdfPath).subarray(0, 4).toString('utf8');
  if (head !== '%PDF') {
    throw new Error(`Expected PDF magic, got ${head}`);
  }
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: fs.readFileSync(pdfPath) });
  const parsed = await parser.getText();
  if (!/[\u0600-\u06FF]/.test(parsed.text)) {
    throw new Error('PDF text missing Arabic script sample');
  }
  console.log(`Wrote ${xlsxPath} and ${pdfPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});