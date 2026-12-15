import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ContextIssue,
  ContextRegisterStatus,
} from '../../organization/entities/context-issue.entity';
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

type IssueLike = {
  id: string;
  title?: string | null;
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
  record: IssueLike,
  keys: string[],
): ReminderRecipient[] {
  const people: Array<ReminderRecipient | null> = [];
  if (keys.includes('owner')) people.push(personRecipient(record.owner));
  if (keys.includes('creator')) people.push(personRecipient(record.createdBy));
  return dedupeRecipients(people);
}

export function contextIssueMatches(
  records: IssueLike[],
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
      title: record.title?.trim() || 'Context issue',
      linkPath: `/context-of-organization/issues/${record.id}`,
      anchorAt,
      recipients,
      ownerUserId: record.owner?.id ?? null,
      siteId: null,
    });
  }
  return matches;
}

@Injectable()
export class ContextIssueReminderSource implements ReminderSource {
  key = REMINDER_SOURCE.contextIssue;
  labelKey = 'reminders.sources.context_issue';
  emailNoun = 'context issue';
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
    @InjectRepository(ContextIssue)
    private readonly issues: Repository<ContextIssue>,
  ) {}

  async findDue(
    rule: ReminderRuleView,
    from: number,
    to: number,
  ): Promise<ReminderMatch[]> {
    if (rule.anchorKey !== 'review_date' || rule.statusKeys.length === 0) {
      return [];
    }
    const rows = await this.issues
      .createQueryBuilder('issue')
      .leftJoinAndSelect('issue.owner', 'owner')
      .leftJoinAndSelect('issue.createdBy', 'createdBy')
      .where('issue.deleted = :deleted', { deleted: false })
      .andWhere('issue.status IN (:...statuses)', { statuses: rule.statusKeys })
      .andWhere('issue.reviewDate BETWEEN :from AND :to', { from, to })
      .getMany();
    return contextIssueMatches(rows, rule, from, to);
  }
}