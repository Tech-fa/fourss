import { OhsMeetingStatus } from '../entities/ohs-meeting.entity';
import { OhsMeetingReminderSource } from './ohs-meeting.source';

describe('OhsMeetingReminderSource.findDue', () => {
  it('loads planned meetings in the anchor window', async () => {
    const from = 100;
    const to = 200;
    const row = {
      id: 'm1',
      title: 'Annual',
      deleted: false,
      status: OhsMeetingStatus.PLANNED,
      meetingDate: 150,
      leaderId: 'lead-1',
      leader: { id: 'lead-1', email: 'l@example.com', fname: 'L', lname: 'D' },
      siteId: 'site-1',
      team: { members: [] },
    };
    const meetings = {
      createQueryBuilder: jest.fn(() => ({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn(async () => [row]),
      })),
    };
    const source = new OhsMeetingReminderSource(meetings as never);
    const matches = await source.findDue(
      {
        id: 'rule',
        sourceKey: 'ohs_meeting',
        anchorKey: 'meeting_date',
        offsetDays: 14,
        direction: 'before',
        recipientKeys: ['leader'],
        statusKeys: [OhsMeetingStatus.PLANNED],
        enabled: true,
      },
      from,
      to,
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].siteId).toBe('site-1');
  });
});