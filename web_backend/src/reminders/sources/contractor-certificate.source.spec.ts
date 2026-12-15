import { ContractorStatus } from '../../contractors/entities/contractor.entity';
import { anchorWindow } from '../reminder.logic';
import { contractorCertificateMatches } from './contractor-certificate.source';

describe('contractorCertificateMatches', () => {
  const contractor = {
    id: 'c-1',
    name: 'Acme Electrical',
    deleted: false,
    status: ContractorStatus.ACTIVE,
    insuranceExpiresOn: Date.UTC(2027, 5, 1),
    wsibClearanceExpiresOn: null,
    corExpiresOn: null,
    owner: {
      id: 'owner-1',
      email: 'owner@example.com',
      fname: 'Pat',
      lname: 'Lee',
    },
    createdBy: {
      id: 'creator-1',
      email: 'creator@example.com',
      fname: 'Alex',
      lname: 'Kim',
    },
  };

  it('matches insurance_expiry anchor for active contractor with ownerUserId', () => {
    const { from, to } = anchorWindow(
      new Date(Date.UTC(2027, 4, 2)),
      30,
      'before',
    );
    const rule = {
      id: 'rule-ins',
      sourceKey: 'contractor_certificate',
      anchorKey: 'insurance_expiry',
      offsetDays: 30,
      direction: 'before' as const,
      recipientKeys: ['owner'],
      statusKeys: [ContractorStatus.ACTIVE],
      enabled: true,
    };
    const matches = contractorCertificateMatches([contractor], rule, from, to);
    expect(matches).toHaveLength(1);
    expect(matches[0].entityId).toBe('c-1');
    expect(matches[0].ownerUserId).toBe('owner-1');
    expect(matches[0].recipients[0].email).toBe('owner@example.com');
  });
});