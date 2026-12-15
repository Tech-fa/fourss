"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const XLSX = __importStar(require("xlsx"));
const export_service_1 = require("../src/export/export.service");
const non_conformity_report_template_1 = require("../src/non-conformities/templates/non-conformity-report.template");
const esc_1 = require("../src/export/templates/esc");
const non_conformity_export_columns_1 = require("../src/non-conformities/non-conformity-export.columns");
const OUT_DIR = path.join(__dirname, '../tmp/export-smoke');
async function main() {
    const i18n = {
        translate: (key) => key.replace(/^exports\./, ''),
    };
    const exportService = new export_service_1.ExportService(i18n);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const xlsxBuffer = await exportService.xlsx(non_conformity_export_columns_1.NON_CONFORMITY_EXPORT_COLUMNS, [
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
    ], { locale: 'en', sheetName: 'Non-conformities' });
    const xlsxPath = path.join(OUT_DIR, 'smoke.xlsx');
    fs.writeFileSync(xlsxPath, xlsxBuffer);
    XLSX.readFile(xlsxPath);
    const smokePdfTemplate = {
        ...non_conformity_report_template_1.nonConformityReportTemplate,
        render: (data, ctx) => `${non_conformity_report_template_1.nonConformityReportTemplate.render(data, ctx)}<p>${(0, esc_1.esc)('عينة باللغة العربية')}</p>`,
    };
    const pdfBuffer = await exportService.pdf(smokePdfTemplate, {
        problemStatement: 'Smoke',
        investigationSummary: 'عينة باللغة العربية',
        rootCauses: ['Cause'],
        immediateActions: [],
        correctiveActions: [],
    }, {
        locale: 'ar',
        generatedBy: 'export-smoke',
        tableRowCount: 0,
    });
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
//# sourceMappingURL=export-smoke.js.map