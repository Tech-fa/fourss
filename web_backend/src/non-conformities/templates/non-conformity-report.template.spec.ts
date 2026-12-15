import { nonConformityReportTemplate } from './non-conformity-report.template';

describe('nonConformityReportTemplate', () => {
  const ctx = {
    t: (key: string) => key,
    locale: 'en',
    dir: 'ltr' as const,
    formatDate: () => '2026-01-01',
    formatDateTime: () => '2026-01-01 09:00',
  };

  it('includes problem statement, root causes and actions (AC-6)', () => {
    const html = nonConformityReportTemplate.render(
      {
        problemStatement: 'Oil spill near line 2',
        investigationSummary: 'Team interviewed operators',
        rootCauses: ['Missing guard'],
        immediateActions: [
          {
            description: 'Contain spill',
            owner: 'Alex',
            dueDate: 1,
            status: 'Open',
            statusEnumPrefix: 'enums.immediateActionStatus',
          },
        ],
        correctiveActions: [
          {
            description: 'Install guard',
            owner: 'Sam',
            dueDate: 2,
            status: 'Open',
            statusEnumPrefix: 'enums.correctiveActionStatus',
          },
        ],
      },
      ctx,
    );
    expect(html).toContain('Oil spill near line 2');
    expect(html).toContain('Missing guard');
    expect(html).toContain('Contain spill');
    expect(html).toContain('Alex');
    expect(html).toContain('Install guard');
    expect(html).toContain('Sam');
  });
});