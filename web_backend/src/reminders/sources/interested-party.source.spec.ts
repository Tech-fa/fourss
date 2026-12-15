import { ContextRegisterStatus } from '../../organization/entities/context-issue.entity';
import { anchorWindow } from '../reminder.logic';
import { interestedPartyMatches } from './interested-party.source';

describe('interestedPartyMatches', () => {
  const party = {
    id: 'party-1',
    name: 'Workers',
    deleted: false,
    status: ContextRegisterStatus.ACTIVE,
    reviewDate: Date.UTC(2027, 2, 1),
    owner: {
      id: 'owner-2',
      email: 'owner2@example.com',
      fname: 'Pat',
      lname: 'Lee',
    },
    createdBy: {
      id: 'creator-2',
      email: 'creator2@example.com',
      fname: 'Alex',
      lname: 'Kim',
    },
  };

  it('matches review_date anchor for active party', () => {
    const { from, to } = anchorWindow(new Date(Date.UTC(2027, 1, 15)), 14, 'before');
    const rule = {
      id: 'rule-2',
      sourceKey: 'interested_party',
      anchorKey: 'review_date',
      offsetDays: 14,
      direction: 'before' as const,
      recipientKeys: ['owner', 'creator'],
      statusKeys: [ContextRegisterStatus.ACTIVE],
      enabled: true,
    };
    const matches = interestedPartyMatches([party], rule, from, to);
    expect(matches).toHaveLength(1);
    expect(matches[0].entityId).toBe('party-1');
    expect(matches[0].recipients.map((r) => r.email).sort()).toEqual([
      'creator2@example.com',
      'owner2@example.com',
    ]);
  });
});