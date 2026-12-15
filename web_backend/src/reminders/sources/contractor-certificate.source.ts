import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contractor, ContractorStatus } from '../../contractors/entities/contractor.entity';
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

type ContractorLike = {
  id: string;
  name?: string | null;
  status?: string;
  deleted?: boolean;
  wsibClearanceExpiresOn?: number | null;
  insuranceExpiresOn?: number | null;
  corExpiresOn?: number | null;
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

const ANCHOR_FIELDS: Record<string, keyof ContractorLike> = {
  wsib_clearance_expiry: 'wsibClearanceExpiresOn',
  insurance_expiry: 'insuranceExpiresOn',
  cor_expiry: 'corExpiresOn',
};

function recipientsFor(
  record: ContractorLike,
  keys: string[],
): ReminderRecipient[] {
  const people: Array<ReminderRecipient | null> = [];
  if (keys.includes('owner')) people.push(personRecipient(record.owner));
  if (keys.includes('creator')) people.push(personRecipient(record.createdBy));
  return dedupeRecipients(people);
}

export function contractorCertificateMatches(
  records: ContractorLike[],
  rule: ReminderRuleView,
  from: number,
  to: number,
): ReminderMatch[] {
  const field = ANCHOR_FIELDS[rule.anchorKey];
  if (!field) return [];
  const matches: ReminderMatch[] = [];
  for (const record of records) {
    if (record.deleted) continue;
    if (!rule.statusKeys.includes(String(record.status))) continue;
    const anchorAt = timestampInWindow(record[field] as number | null, from, to);
    if (anchorAt == null) continue;
    const recipients = recipientsFor(record, rule.recipientKeys);
    if (!recipients.length) continue;
    matches.push({
      entityId: record.id,
      title: record.name?.trim() || 'Contractor',
      linkPath: `/operations/contractors/${record.id}`,
      anchorAt,
      recipients,
      ownerUserId: record.owner?.id ?? null,
      siteId: null,
    });
  }
  return matches;
}

@Injectable()
export class ContractorCertificateReminderSource implements ReminderSource {
  key = REMINDER_SOURCE.contractorCertificate;
  labelKey = 'reminders.sources.contractor_certificate';
  emailNoun = 'contractor certificate';
  anchors = [
    {
      key: 'wsib_clearance_expiry',
      labelKey: 'reminders.anchors.wsib_clearance_expiry',
      emailLabel: 'WSIB clearance expiry',
    },
    {
      key: 'insurance_expiry',
      labelKey: 'reminders.anchors.insurance_expiry',
      emailLabel: 'insurance expiry',
    },
    {
      key: 'cor_expiry',
      labelKey: 'reminders.anchors.cor_expiry',
      emailLabel: 'COR expiry',
    },
  ];
  recipients = [
    { key: 'owner', labelKey: 'reminders.recipients.owner' },
    { key: 'creator', labelKey: 'reminders.recipients.creator' },
  ];
  statuses = [
    {
      key: ContractorStatus.ACTIVE,
      labelKey: 'reminders.statuses.active',
    },
  ];
  defaultRecipientKeys = ['owner'];
  defaultStatusKeys = [ContractorStatus.ACTIVE];

  constructor(
    @InjectRepository(Contractor)
    private readonly contractors: Repository<Contractor>,
  ) {}

  async findDue(
    rule: ReminderRuleView,
    from: number,
    to: number,
  ): Promise<ReminderMatch[]> {
    const field = ANCHOR_FIELDS[rule.anchorKey];
    if (!field || rule.statusKeys.length === 0) {
      return [];
    }
    const column =
      field === 'wsibClearanceExpiresOn'
        ? 'wsib_clearance_expires_on'
        : field === 'insuranceExpiresOn'
          ? 'insurance_expires_on'
          : 'cor_expires_on';
    const rows = await this.contractors
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.owner', 'owner')
      .leftJoinAndSelect('c.createdBy', 'createdBy')
      .where('c.deleted = :deleted', { deleted: false })
      .andWhere('c.status IN (:...statuses)', { statuses: rule.statusKeys })
      .andWhere(`c.${column} BETWEEN :from AND :to`, { from, to })
      .getMany();
    return contractorCertificateMatches(rows, rule, from, to);
  }
}