import type { PdfTemplate } from '../../export/export.types';
import { esc } from '../../export/templates/esc';
import type { AuditReportData } from '../audit-report.builder';

function paragraph(label: string, value: string): string {
  return `<p><strong>${esc(label)}:</strong> ${esc(value || '—')}</p>`;
}

export const auditReportTemplate: PdfTemplate<AuditReportData> = {
  name: 'audit-report',
  titleKey: 'report.audit.title',
  tableRowCount: (data) =>
    data.findingsByGrade.length + data.samples.length + data.distribution.length,
  render(data, ctx) {
    const teamRows = data.team
      .map(
        (m) =>
          `<tr><td>${esc(m.name)}</td><td>${esc(m.role)}</td></tr>`,
      )
      .join('');
    const findingRows = data.findingsByGrade
      .map(
        (f) =>
          `<tr><td>${esc(f.gradeName)}</td><td>${esc(f.citation)}</td><td>${esc(f.statement)}</td><td>${esc(f.evidence)}</td></tr>`,
      )
      .join('');
    const sampleRows = data.samples
      .map(
        (s) =>
          `<tr><td>${esc(s.questionText)}</td><td>${esc(s.population)}</td><td>${esc(String(s.populationSize ?? ''))}</td><td>${esc(String(s.sampleSize ?? ''))}</td><td>${esc(s.method)}</td><td>${esc(s.recordIds.join(', '))}</td></tr>`,
      )
      .join('');
    const distRows = data.distribution
      .map(
        (r) =>
          `<tr><td>${esc(r.name)}</td><td>${esc(r.email ?? '')}</td></tr>`,
      )
      .join('');
    const ncRows = data.followUpNonConformities
      .map(
        (nc) =>
          `<tr><td>${esc(nc.name)}</td><td>${esc(nc.status)}</td></tr>`,
      )
      .join('');

    return `
      <section>
        <h2>${esc(ctx.t('report.audit.header'))}</h2>
        <p>${esc(ctx.t('report.audit.issue'))} ${data.issueNumber} — ${esc(data.auditId)}</p>
      </section>
      <section>
        <h2>${esc(ctx.t('report.audit.plan'))}</h2>
        ${paragraph(ctx.t('report.audit.objective'), data.objective)}
        ${paragraph(ctx.t('report.audit.scope'), data.scope)}
        ${paragraph(ctx.t('report.audit.criteria'), data.criteria)}
        ${paragraph(ctx.t('report.audit.method'), data.method ?? '')}
        ${paragraph(ctx.t('report.audit.auditeeTeams'), data.auditeeTeams.join(', '))}
        ${paragraph(ctx.t('report.audit.auditeeUsers'), data.auditeeUsers.join(', '))}
        ${paragraph(ctx.t('report.audit.workerReps'), data.workerRepUsers.join(', '))}
        ${paragraph(ctx.t('report.audit.workerRepInvolvement'), data.workerRepInvolvement ?? '')}
      </section>
      <section>
        <h2>${esc(ctx.t('report.audit.team'))}</h2>
        <table class="data"><tr><th>${esc(ctx.t('report.audit.teamMember'))}</th><th>${esc(ctx.t('report.audit.teamRole'))}</th></tr>${teamRows}</table>
      </section>
      <section>
        <h2>${esc(ctx.t('report.audit.conclusions'))}</h2>
        ${paragraph(ctx.t('report.audit.conclusionConformity'), data.conclusionConformity ?? '')}
        ${paragraph(ctx.t('report.audit.conclusionEffectiveness'), data.conclusionEffectiveness ?? '')}
      </section>
      <section>
        <h2>${esc(ctx.t('report.audit.findings'))}</h2>
        <table class="data"><tr><th>${esc(ctx.t('report.audit.grade'))}</th><th>${esc(ctx.t('report.audit.citation'))}</th><th>${esc(ctx.t('report.audit.statement'))}</th><th>${esc(ctx.t('report.audit.evidence'))}</th></tr>${findingRows}</table>
      </section>
      <section>
        <h2>${esc(ctx.t('report.audit.sampling'))}</h2>
        <table class="data"><tr><th>${esc(ctx.t('report.audit.question'))}</th><th>${esc(ctx.t('report.audit.population'))}</th><th>${esc(ctx.t('report.audit.populationSize'))}</th><th>${esc(ctx.t('report.audit.sampleSize'))}</th><th>${esc(ctx.t('report.audit.sampleMethod'))}</th><th>${esc(ctx.t('report.audit.recordIds'))}</th></tr>${sampleRows}</table>
        ${paragraph(ctx.t('report.audit.samplingLimitations'), data.samplingLimitations ?? '')}
      </section>
      <section>
        <h2>${esc(ctx.t('report.audit.distribution'))}</h2>
        <table class="data"><tr><th>${esc(ctx.t('report.audit.recipient'))}</th><th>${esc(ctx.t('report.audit.email'))}</th></tr>${distRows}</table>
      </section>
      <section>
        <h2>${esc(ctx.t('report.audit.followUp'))}</h2>
        ${paragraph(ctx.t('report.audit.followUpSummary'), data.followUpSummary ?? '')}
        <table class="data"><tr><th>${esc(ctx.t('report.audit.nc'))}</th><th>${esc(ctx.t('report.audit.ncStatus'))}</th></tr>${ncRows}</table>
      </section>
    `;
  },
};