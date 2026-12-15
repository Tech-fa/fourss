import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  OhsOpportunity,
  OhsOpportunityStatus,
} from '../../ohs-opportunity/entities/ohs-opportunity.entity';
import {
  dedupeRecipients,
  personRecipient,
  REMINDER_SOURCE,
  timestampInWindow,
  type ReminderMatch,
  type ReminderRecipient,
  type ReminderRuleView,
  type ReminderSource,
} from '../reminder.logic';

const ANCHORS = {
  target_date: 'targetDate',
} as const;

type OpportunityLike = {
  id: string;
  title?: string | null;
  status?: string;
  deleted?: boolean;
  targetDate?: number | string | null;
  ownerId?: string;
  owner?: {
    id?: string;
    email?: string | null;
    fname?: string | null;
    lname?: string | null;
    deleted?: boolean;
  } | null;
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
  record: OpportunityLike,
  keys: string[],
): ReminderRecipient[] {
  const people: Array<ReminderRecipient | null> = [];
  if (keys.includes('owner')) {
    people.push(personRecipient(record.owner));
  }
  if (keys.includes('team')) {
    for (const member of record.team?.members ?? []) {
      people.push(personRecipient(member?.user ?? undefined));
    }
  }
  return dedupeRecipients(people);
}

export function ohsOpportunityMatches(
  records: OpportunityLike[],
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
      title: record.title?.trim() || 'OH&S opportunity',
      linkPath: `/plan/ohs-opportunities/${record.id}`,
      anchorAt,
      recipients,
      ownerUserId: record.owner?.id ?? record.ownerId ?? null,
      siteId: null,
    });
  }
  return matches;
}

@Injectable()
export class OhsOpportunityReminderSource implements ReminderSource {
  key = REMINDER_SOURCE.ohsOpportunity;
  labelKey = 'reminders.sources.ohs_opportunity';
  emailNoun = 'OH&S opportunity';
  anchors = [
    {
      key: 'target_date',
      labelKey: 'reminders.anchors.target_date',
      emailLabel: 'target date',
    },
  ];
  recipients = [
    { key: 'owner', labelKey: 'reminders.recipients.owner' },
    { key: 'team', labelKey: 'reminders.recipients.team' },
  ];
  statuses = [
    {
      key: OhsOpportunityStatus.IDENTIFIED,
      labelKey: 'reminders.statuses.identified',
    },
    {
      key: OhsOpportunityStatus.APPROVED,
      labelKey: 'reminders.statuses.approved',
    },
    {
      key: OhsOpportunityStatus.IN_PROGRESS,
      labelKey: 'reminders.statuses.in_progress',
    },
  ];
  defaultRecipientKeys = ['owner', 'team'];
  defaultStatusKeys = [
    OhsOpportunityStatus.IDENTIFIED,
    OhsOpportunityStatus.APPROVED,
    OhsOpportunityStatus.IN_PROGRESS,
  ];

  constructor(
    @InjectRepository(OhsOpportunity)
    private readonly opportunities: Repository<OhsOpportunity>,
  ) {}

  async findDue(
    rule: ReminderRuleView,
    from: number,
    to: number,
  ): Promise<ReminderMatch[]> {
    const anchor = ANCHORS[rule.anchorKey as keyof typeof ANCHORS];
    if (!anchor || rule.statusKeys.length === 0) return [];
    const rows = await this.opportunities
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.owner', 'owner')
      .leftJoinAndSelect('o.team', 'team')
      .leftJoinAndSelect('team.members', 'member')
      .leftJoinAndSelect('member.user', 'user')
      .where('o.deleted = :deleted', { deleted: false })
      .andWhere('o.status IN (:...statuses)', { statuses: rule.statusKeys })
      .andWhere(`o.${anchor} BETWEEN :from AND :to`, { from, to })
      .getMany();
    return ohsOpportunityMatches(rows, rule, from, to);
  }
}