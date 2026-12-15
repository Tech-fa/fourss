import { ohsMeetingMinutesTemplate } from './ohs-meeting-minutes.template';

describe('ohsMeetingMinutesTemplate', () => {
  it('renders agenda, attendance, minutes and inputs', () => {
    const html = ohsMeetingMinutesTemplate.render(
      {
        title: 'Annual',
        meetingDateLabel: '2026-01-01',
        location: 'Hall',
        attendanceRate: '77.50%',
        attendedSummary: '31 / 40',
        minutes: 'Done',
        agendaRows: [{ topic: 'Welcome', presenter: 'CEO', minutes: '5' }],
        inputRows: [
          {
            raisedBy: 'Worker',
            input: 'PPE?',
            response: 'Ordered',
            actions: 'Yes',
          },
        ],
      },
      {
        t: (k: string) => k,
        formatDateTime: (v: unknown) => String(v),
        locale: 'en',
        timeZone: 'America/Toronto',
      },
    );
    expect(html).toContain('Welcome');
    expect(html).toContain('77.50%');
    expect(html).toContain('PPE?');
  });
});