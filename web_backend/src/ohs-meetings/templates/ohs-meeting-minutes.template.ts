import type { PdfTemplate } from '../../export/export.types';
import { esc } from '../../export/templates/esc';

export type OhsMeetingMinutesPdfData = {
  title: string;
  meetingDateLabel: string;
  location: string;
  attendanceRate: string;
  attendedSummary: string;
  minutes: string;
  agendaRows: Array<{ topic: string; presenter: string; minutes: string }>;
  inputRows: Array<{
    raisedBy: string;
    input: string;
    response: string;
    actions: string;
  }>;
};

export const ohsMeetingMinutesTemplate: PdfTemplate<OhsMeetingMinutesPdfData> = {
  name: 'ohs-meeting-minutes',
  titleKey: 'report.ohsMeeting.title',
  tableRowCount: (data) =>
    data.agendaRows.length + data.inputRows.length + 1,
  render(data, ctx) {
    const agendaHead = `<tr><th>${esc(ctx.t('report.ohsMeeting.topic'))}</th><th>${esc(ctx.t('report.ohsMeeting.presenter'))}</th><th>${esc(ctx.t('report.ohsMeeting.minutesAllotted'))}</th></tr>`;
    const agendaBody = data.agendaRows
      .map(
        (row) => `<tr>
          <td>${esc(row.topic)}</td>
          <td>${esc(row.presenter)}</td>
          <td>${esc(row.minutes)}</td>
        </tr>`,
      )
      .join('');
    const inputHead = `<tr><th>${esc(ctx.t('report.ohsMeeting.raisedBy'))}</th><th>${esc(ctx.t('report.ohsMeeting.input'))}</th><th>${esc(ctx.t('report.ohsMeeting.response'))}</th><th>${esc(ctx.t('report.ohsMeeting.actions'))}</th></tr>`;
    const inputBody = data.inputRows
      .map(
        (row) => `<tr>
          <td>${esc(row.raisedBy)}</td>
          <td>${esc(row.input)}</td>
          <td>${esc(row.response)}</td>
          <td>${esc(row.actions)}</td>
        </tr>`,
      )
      .join('');
    return `
      <section>
        <h2>${esc(data.title)}</h2>
        <p><strong>${esc(ctx.t('report.ohsMeeting.meetingDate'))}:</strong> ${esc(data.meetingDateLabel)}</p>
        <p><strong>${esc(ctx.t('report.ohsMeeting.location'))}:</strong> ${esc(data.location)}</p>
        <p><strong>${esc(ctx.t('report.ohsMeeting.attendanceRate'))}:</strong> ${esc(data.attendanceRate)}</p>
        <p>${esc(data.attendedSummary)}</p>
      </section>
      <section>
        <h2>${esc(ctx.t('report.ohsMeeting.agenda'))}</h2>
        <table class="data">${agendaHead}${agendaBody}</table>
      </section>
      <section>
        <h2>${esc(ctx.t('report.ohsMeeting.minutes'))}</h2>
        <p>${esc(data.minutes)}</p>
      </section>
      <section>
        <h2>${esc(ctx.t('report.ohsMeeting.workerInput'))}</h2>
        <table class="data">${inputHead}${inputBody}</table>
      </section>
    `;
  },
};