import { anchorWindow } from '../reminder.logic';
import {
  DocumentReminderSource,
  documentMatches,
} from './document.source';
import { DocumentStatus } from '../../document/document.enums';
import { fromLocalDate } from '../../util/deadline';

describe('documentMatches', () => {
  const toronto = 'America/Toronto';
  const anchorMs = fromLocalDate('2027-01-31', toronto, 12);

  const record = {
    id: 'doc-1',
    title: 'Safety policy',
    deleted: false,
    currentVersion: 1,
    nextReviewDate: anchorMs,
    ownerId: 'owner-1',
    owner: {
      id: 'owner-1',
      email: 'owner@example.com',
      fname: 'Alex',
      lname: 'Owner',
    },
    versions: [{ versionNumber: 1, status: DocumentStatus.PUBLISHED }],
  };

  it('matches published documents on next_review_date for owner recipient (AC-9)', () => {
    const runDay = new Date(fromLocalDate('2027-01-01', toronto));
    const { from, to } = anchorWindow(runDay, 30, 'before');
    const rule = {
      id: 'rule-1',
      sourceKey: 'document',
      anchorKey: 'next_review_date',
      offsetDays: 30,
      direction: 'before' as const,
      recipientKeys: ['owner'],
      statusKeys: [DocumentStatus.PUBLISHED],
      enabled: true,
    };
    const matches = documentMatches([record], rule, from, to);
    expect(matches).toHaveLength(1);
    expect(matches[0].entityId).toBe('doc-1');
    expect(matches[0].recipients[0].email).toBe('owner@example.com');
  });

  it('skips non-published current versions for next_review_date anchor', () => {
    const draft = {
      ...record,
      id: 'doc-2',
      versions: [{ versionNumber: 1, status: DocumentStatus.PENDING }],
    };
    const { from, to } = anchorWindow(new Date(anchorMs), 0, 'before');
    const rule = {
      id: 'rule-1',
      sourceKey: 'document',
      anchorKey: 'next_review_date',
      offsetDays: 0,
      direction: 'before' as const,
      recipientKeys: ['owner'],
      statusKeys: [DocumentStatus.PENDING],
      enabled: true,
    };
    expect(documentMatches([draft], rule, from, to)).toHaveLength(0);
  });
});

describe('DocumentReminderSource catalog', () => {
  const source = new DocumentReminderSource({} as never);

  it('lists next_review_date and not due_date', () => {
    const keys = source.anchors.map((a) => a.key);
    expect(keys).toContain('next_review_date');
    expect(keys).not.toContain('due_date');
    expect(source.defaultRecipientKeys).toEqual(['owner']);
  });
});