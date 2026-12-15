import { ContextRegisterStatus } from '../../organization/entities/context-issue.entity';
import { anchorWindow } from '../reminder.logic';
import { contextIssueMatches } from './context-issue.source';

describe('contextIssueMatches', () => {
  const issue = {
    id: 'issue-1',
    title: 'Supply chain',
    deleted: false,
    status: ContextRegisterStatus.ACTIVE,
    reviewDate: Date.UTC(2027, 2, 1),
    owner: {
      id: 'owner-1',
      email: 'owner@example.com',
      fname: 'Olga',
      lname: 'Owner',
    },
    createdBy: {
      id: 'creator-1',
      email: 'creator@example.com',
      fname: 'Chris',
      lname: 'Creator',
    },
  };

  it('reminds owner with ownerUserId on review date window (AC-5)', () => {
    const { from, to } = anchorWindow(new Date(Date.UTC(2027, 1, 15)), 14, 'before');
    const rule = {
      id: 'rule-1',
      sourceKey: 'context_issue',
      anchorKey: 'review_date',
      offsetDays: 14,
      direction: 'before' as const,
      recipientKeys: ['owner'],
      statusKeys: [ContextRegisterStatus.ACTIVE],
      enabled: true,
    };
    const matches = contextIssueMatches([issue], rule, from, to);
    expect(matches).toHaveLength(1);
    expect(matches[0].ownerUserId).toBe('owner-1');
    expect(matches[0].recipients[0].email).toBe('owner@example.com');
  });
});