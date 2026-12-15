import {
  OhsOpportunityStatus,
} from '../../ohs-opportunity/entities/ohs-opportunity.entity';
import { anchorWindow } from '../reminder.logic';
import { ohsOpportunityMatches } from './ohs-opportunity.source';

describe('ohsOpportunityMatches (AC-5)', () => {
  const active = {
    id: 'opp-1',
    title: 'Lift assist',
    deleted: false,
    status: OhsOpportunityStatus.IDENTIFIED,
    targetDate: Date.UTC(2027, 8, 15),
    ownerId: 'owner-1',
    owner: {
      id: 'owner-1',
      email: 'owner@example.com',
      fname: 'Pat',
      lname: 'Owner',
    },
    team: { members: [] },
  };

  it('matches ownerUserId on 7 days before target date only for active statuses', () => {
    const rule = {
      id: 'rule-1',
      sourceKey: 'ohs_opportunity',
      anchorKey: 'target_date',
      offsetDays: 7,
      direction: 'before' as const,
      recipientKeys: ['owner'],
      statusKeys: [
        OhsOpportunityStatus.IDENTIFIED,
        OhsOpportunityStatus.APPROVED,
        OhsOpportunityStatus.IN_PROGRESS,
      ],
      enabled: true,
    };
    const { from, to } = anchorWindow(new Date(Date.UTC(2027, 8, 8)), 7, 'before');
    const matches = ohsOpportunityMatches([active], rule, from, to);
    expect(matches).toHaveLength(1);
    expect(matches[0].ownerUserId).toBe('owner-1');
    expect(matches[0].siteId).toBeNull();

    const offDay = anchorWindow(new Date(Date.UTC(2027, 8, 9)), 7, 'before');
    expect(
      ohsOpportunityMatches([active], rule, offDay.from, offDay.to),
    ).toHaveLength(0);
  });

  it('never matches realized opportunities', () => {
    const realized = {
      ...active,
      status: OhsOpportunityStatus.REALIZED,
    };
    const rule = {
      id: 'rule-1',
      sourceKey: 'ohs_opportunity',
      anchorKey: 'target_date',
      offsetDays: 7,
      direction: 'before' as const,
      recipientKeys: ['owner'],
      statusKeys: [OhsOpportunityStatus.IDENTIFIED],
      enabled: true,
    };
    const { from, to } = anchorWindow(new Date(Date.UTC(2027, 8, 8)), 7, 'before');
    expect(ohsOpportunityMatches([realized], rule, from, to)).toHaveLength(0);
  });
});