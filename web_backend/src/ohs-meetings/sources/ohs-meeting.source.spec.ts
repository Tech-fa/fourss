import { TZDate } from '@date-fns/tz';
import { OhsMeetingStatus } from '../entities/ohs-meeting.entity';
import { anchorWindow } from '../../reminders/reminder.logic';
import { ohsMeetingMatches } from './ohs-meeting.source';

describe('ohsMeetingMatches (AC-5)', () => {
  const planned = {
    id: 'meet-2028',
    title: 'Annual meeting',
    deleted: false,
    status: OhsMeetingStatus.PLANNED,
    meetingDate: new TZDate(2028, 1, 10, 9, 0, 0, 0, 'America/Toronto').getTime(),
    leaderId: 'lead-1',
    leader: {
      id: 'lead-1',
      email: 'lead@example.com',
      fname: 'Lee',
      lname: 'Der',
    },
    siteId: null,
    team: { members: [] },
  };

  it('matches leaderUserId on 14 days before meeting date only', () => {
    const rule = {
      id: 'rule-meet',
      sourceKey: 'ohs_meeting',
      anchorKey: 'meeting_date',
      offsetDays: 14,
      direction: 'before' as const,
      recipientKeys: ['leader', 'team'],
      statusKeys: [OhsMeetingStatus.PLANNED],
      enabled: true,
    };
    const { from, to } = anchorWindow(new Date(2028, 0, 27), 14, 'before');
    const matches = ohsMeetingMatches([planned], rule, from, to);
    expect(matches).toHaveLength(1);
    expect(matches[0].ownerUserId).toBe('lead-1');

    const offDay = anchorWindow(new Date(2028, 0, 26), 14, 'before');
    expect(ohsMeetingMatches([planned], rule, offDay.from, offDay.to)).toHaveLength(
      0,
    );
  });
});