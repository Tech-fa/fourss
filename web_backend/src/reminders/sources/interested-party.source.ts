import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContextRegisterStatus } from '../../organization/entities/context-issue.entity';
import { InterestedParty } from '../../organization/entities/interested-party.entity';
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

type PartyLike = {
  id: string;
  name?: string | null;
  status?: string;
  deleted?: boolean;
  reviewDate?: number | string | null;
  owner?: {
    id?: string;
    email?: string | null;
    fname?: string | null;
    lname?: string | null;
    deleted?: boolean;
  } | null;
  createdBy?: {
    id?: string;
    email?: string | null;
    fname?: string | null;
    lname?: string | null;
    deleted?: boolean;
  } | null;
};

function recipientsFor(
  record: PartyLike,
  keys: string[],
): ReminderRecipient[] {
  const people: Array<ReminderRecipient | null> = [];
  if (keys.includes('owner')) people.push(personRecipient(record.owner));
  if (keys.includes('creator')) people.push(personRecipient(record.createdBy));
  return dedupeRecipients(people);
}

export function interestedPartyMatches(
  records: PartyLike[],
  rule: ReminderRuleView,
  from: number,
  to: number,
): ReminderMatch[] {
  if (rule.anchorKey !== 'review_date') return [];
  const matches: ReminderMatch[] = [];
  for (const record of records) {
    if (record.deleted) continue;
    if (!rule.statusKeys.includes(String(record.status))) continue;
    const anchorAt = timestampInWindow(record.reviewDate, from, to);
    if (anchorAt == null) continue;
    const recipients = recipientsFor(record, rule.recipientKeys);
    if (!recipients.length) continue;
    matches.push({
      entityId: record.id,
      title: record.name?.trim() || 'Interested party',
      linkPath: `/context-of-organization/interested-parties/${record.id}`,
      anchorAt,
      recipients,
      ownerUserId: record.owner?.id ?? null,
      siteId: null,
    });
  }
  return matches;
}

@Injectable()
export class InterestedPartyReminderSource implements ReminderSource {
  key = REMINDER_SOURCE.interestedParty;
  labelKey = 'reminders.sources.interested_party';
  emailNoun = 'interested party';
  anchors = [
    {
      key: 'review_date',
      labelKey: 'reminders.anchors.review_date',
      emailLabel: 'review date',
    },
  ];
  recipients = [
    { key: 'owner', labelKey: 'reminders.recipients.owner' },
    { key: 'creator', labelKey: 'reminders.recipients.creator' },
  ];
  statuses = [
    {
      key: ContextRegisterStatus.ACTIVE,
      labelKey: 'reminders.statuses.active',
    },
  ];
  defaultRecipientKeys = ['owner'];
  defaultStatusKeys = [ContextRegisterStatus.ACTIVE];

  constructor(
    @InjectRepository(InterestedParty)
    private readonly parties: Repository<InterestedParty>,
  ) {}

  async findDue(
    rule: ReminderRuleView,
    from: number,
    to: number,
  ): Promise<ReminderMatch[]> {
    if (rule.anchorKey !== 'review_date' || rule.statusKeys.length === 0) {
      return [];
    }
    const rows = await this.parties
      .createQueryBuilder('party')
      .leftJoinAndSelect('party.owner', 'owner')
      .leftJoinAndSelect('party.createdBy', 'createdBy')
      .where('party.deleted = :deleted', { deleted: false })
      .andWhere('party.status IN (:...statuses)', { statuses: rule.statusKeys })
      .andWhere('party.reviewDate BETWEEN :from AND :to', { from, to })
      .getMany();
    return interestedPartyMatches(rows, rule, from, to);
  }
}