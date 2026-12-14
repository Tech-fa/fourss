import { anchorWindow } from '../reminder.logic';
import {
  RISK_ASSESSMENT_REMINDER_STATUS,
  riskAssessmentMatches,
} from './risk-assessment.source';

describe('riskAssessmentMatches', () => {
  const assessment = {
    id: 'ra-1',
    name: 'Quarterly review',
    deleted: false,
    nextReviewDate: Date.UTC(2027, 3, 15),
    team: {
      members: [
        {
          user: {
            email: 'owner@example.com',
            fname: 'Sam',
            lname: 'Reviewer',
          },
        },
      ],
    },
  };

  it('finds assessment when anchor is inside the reminder window (AC-12)', () => {
    const { from, to } = anchorWindow(new Date(Date.UTC(2027, 3, 1)), 14, 'before');
    const rule = {
      id: 'rule-1',
      sourceKey: 'risk_assessment',
      anchorKey: 'next_review_date',
      offsetDays: 14,
      direction: 'before' as const,
      recipientKeys: ['team'],
      statusKeys: [RISK_ASSESSMENT_REMINDER_STATUS],
      enabled: true,
    };
    const matches = riskAssessmentMatches([assessment], rule, from, to);
    expect(matches).toHaveLength(1);
    expect(matches[0].entityId).toBe('ra-1');
    expect(matches[0].recipients[0].email).toBe('owner@example.com');
  });

  it('does not match outside the reminder window', () => {
    const { from, to } = anchorWindow(new Date(Date.UTC(2027, 3, 2)), 14, 'before');
    const rule = {
      id: 'rule-1',
      sourceKey: 'risk_assessment',
      anchorKey: 'next_review_date',
      offsetDays: 14,
      direction: 'before' as const,
      recipientKeys: ['team'],
      statusKeys: [RISK_ASSESSMENT_REMINDER_STATUS],
      enabled: true,
    };
    expect(riskAssessmentMatches([assessment], rule, from, to)).toHaveLength(0);
  });
});