import { anchorWindow } from '../reminder.logic';
import { auditorCertificateMatches } from './auditor-certificate.source';

describe('auditorCertificateMatches', () => {
  const expires = Date.UTC(2027, 5, 30);
  const { from, to } = anchorWindow(new Date(Date.UTC(2027, 4, 31)), 30, 'before');

  it('matches certificate expiring on anchor day with 30-day before rule window', () => {
    const matches = auditorCertificateMatches(
      [
        {
          id: 'rec-1',
          kind: 'lead_auditor_certificate',
          title: 'Lead course',
          expiresOn: expires,
          auditPersonnel: {
            email: 'maria@example.com',
            firstName: 'Maria',
            lastName: 'Lee',
          },
        },
      ],
      {
        anchorKey: 'expires_on',
        recipientKeys: ['auditor'],
        statusKeys: ['active'],
        offsetDays: 30,
        direction: 'before',
      } as any,
      from,
      to,
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].entityId).toBe('rec-1');
    expect(matches[0].recipients[0].email).toBe('maria@example.com');
  });
});