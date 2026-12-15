import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  OhsMeeting,
  OhsMeetingStatus,
} from '../entities/ohs-meeting.entity';
import {
  dedupeRecipients,
  personRecipient,
  REMINDER_SOURCE,
  timestampInWindow,
  type ReminderMatch,
  type ReminderRecipient,
  type ReminderRuleView,
  type ReminderSource,
} from '../../reminders/reminder.logic';

const ANCHORS = {
  meeting_date: 'meetingDate',
} as const;

type MeetingLike = {
  id: string;
  title?: string | null;
  status?: string;
  deleted?: boolean;
  meetingDate?: number | string | null;
  leaderId?: string;
  leader?: {
    id?: string;
    email?: string | null;
    fname?: string | null;
    lname?: string | null;
    deleted?: boolean;
  } | null;
  siteId?: string | null;
  team?: {
    members?: Array<{
      user?: {
        email?: string | null;
        fname?: string | null;
        lname?: string | null;
        deleted?: boolean;
      } | null;
    } | null>;
  } | null;
};

function recipientsFor(
  record: MeetingLike,
  keys: string[],
): ReminderRecipient[] {
  const people: Array<ReminderRecipient | null> = [];
  if (keys.includes('leader')) {
    people.push(personRecipient(record.leader));
  }
  if (keys.includes('team')) {
    for (const member of record.team?.members ?? []) {
      people.push(personRecipient(member?.user ?? undefined));
    }
  }
  return dedupeRecipients(people);
}

export function ohsMeetingMatches(
  records: MeetingLike[],
  rule: ReminderRuleView,
  from: number,
  to: number,
): ReminderMatch[] {
  const anchor = ANCHORS[rule.anchorKey as keyof typeof ANCHORS];
  if (!anchor) return [];
  const matches: ReminderMatch[] = [];
  for (const record of records) {
    if (record.deleted) continue;
    if (!rule.statusKeys.includes(String(record.status))) continue;
    const anchorAt = timestampInWindow(record[anchor], from, to);
    if (anchorAt == null) continue;
    const recipients = recipientsFor(record, rule.recipientKeys);
    if (!recipients.length) continue;
    matches.push({
      entityId: record.id,
      title: record.title?.trim() || 'OH&S meeting',
      linkPath: `/plan/ohs-meetings/${record.id}`,
      anchorAt,
      recipients,
      ownerUserId: record.leader?.id ?? record.leaderId ?? null,
      siteId: record.siteId ?? null,
    });
  }
  return matches;
}

@Injectable()
export class OhsMeetingReminderSource implements ReminderSource {
  key = REMINDER_SOURCE.ohsMeeting;
  labelKey = 'reminders.sources.ohs_meeting';
  emailNoun = 'OH&S meeting';
  anchors = [
    {
      key: 'meeting_date',
      labelKey: 'reminders.anchors.meeting_date',
      emailLabel: 'meeting date',
    },
  ];
  recipients = [
    { key: 'leader', labelKey: 'reminders.recipients.leader' },
    { key: 'team', labelKey: 'reminders.recipients.team' },
  ];
  statuses = [
    {
      key: OhsMeetingStatus.PLANNED,
      labelKey: 'reminders.statuses.planned',
    },
  ];
  defaultRecipientKeys = ['leader', 'team'];
  defaultStatusKeys = [OhsMeetingStatus.PLANNED];

  constructor(
    @InjectRepository(OhsMeeting)
    private readonly meetings: Repository<OhsMeeting>,
  ) {}

  async findDue(
    rule: ReminderRuleView,
    from: number,
    to: number,
  ): Promise<ReminderMatch[]> {
    const anchor = ANCHORS[rule.anchorKey as keyof typeof ANCHORS];
    if (!anchor || rule.statusKeys.length === 0) return [];
    const rows = await this.meetings
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.leader', 'leader')
      .leftJoinAndSelect('m.team', 'team')
      .leftJoinAndSelect('team.members', 'member')
      .leftJoinAndSelect('member.user', 'user')
      .where('m.deleted = :deleted', { deleted: false })
      .andWhere('m.status IN (:...statuses)', { statuses: rule.statusKeys })
      .andWhere(`m.${anchor} BETWEEN :from AND :to`, { from, to })
      .getMany();
    return ohsMeetingMatches(rows, rule, from, to);
  }
}