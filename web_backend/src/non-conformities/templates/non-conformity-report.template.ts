import type { PdfTemplate } from '../../export/export.types';
import { esc } from '../../export/templates/esc';

export type NonConformityReportActionRow = {
  description: string;
  owner: string;
  dueDate: number | null;
  status: string;
  statusEnumPrefix: string;
};

export type NonConformityReportData = {
  problemStatement: string;
  investigationSummary: string;
  rootCauses: string[];
  immediateActions: NonConformityReportActionRow[];
  correctiveActions: NonConformityReportActionRow[];
};

function renderActionTable(
  title: string,
  rows: NonConformityReportActionRow[],
  ctx: {
    t: (k: string) => string;
    formatDate: (v: unknown) => string;
  },
): string {
  const head = `<tr><th>${esc(ctx.t('report.nc.owner'))}</th><th>${esc(ctx.t('report.nc.dueDate'))}</th><th>${esc(ctx.t('report.nc.status'))}</th><th>${esc(ctx.t('report.nc.problemStatement'))}</th></tr>`;
  const body = rows
    .map(
      (row) => `<tr>
        <td>${esc(row.owner)}</td>
        <td>${esc(row.dueDate != null ? ctx.formatDate(row.dueDate) : '')}</td>
        <td>${esc(row.status)}</td>
        <td>${esc(row.description)}</td>
      </tr>`,
    )
    .join('');
  return `<section><h2>${esc(title)}</h2><table class="data">${head}${body}</table></section>`;
}

export const nonConformityReportTemplate: PdfTemplate<NonConformityReportData> = {
  name: 'non-conformity-report',
  titleKey: 'report.nc.title',
  tableRowCount: (data) =>
    data.immediateActions.length + data.correctiveActions.length,
  render(data, ctx) {
    const causes =
      data.rootCauses.length > 0
        ? `<ul>${data.rootCauses.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`
        : `<p>—</p>`;
    return `
      <section>
        <h2>${esc(ctx.t('report.nc.details'))}</h2>
        <p><strong>${esc(ctx.t('report.nc.problemStatement'))}:</strong> ${esc(data.problemStatement)}</p>
      </section>
      <section>
        <h2>${esc(ctx.t('report.nc.investigation'))}</h2>
        <p>${esc(data.investigationSummary || ctx.t('report.nc.noInvestigation'))}</p>
      </section>
      <section>
        <h2>${esc(ctx.t('report.nc.rootCauses'))}</h2>
        ${causes}
      </section>
      ${renderActionTable(ctx.t('report.nc.immediateActions'), data.immediateActions, ctx)}
      ${renderActionTable(ctx.t('report.nc.correctiveActions'), data.correctiveActions, ctx)}
    `;
  },
};