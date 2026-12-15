import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditorCompetenceRecord } from '../../audit/entities/auditor-competence-record.entity';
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

export const AUDITOR_CERTIFICATE_REMINDER_STATUS = 'active';

type RecordLike = {
  id: string;
  kind?: string;
  title?: string | null;
  expiresOn?: number | null;
  deleted?: boolean;
  auditPersonnel?: {
    id?: string;
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    deleted?: boolean;
  } | null;
};

const ANCHORS = {
  expires_on: 'expiresOn',
} as const;

function auditorRecipient(record: RecordLike): ReminderRecipient | null {
  const personnel = record.auditPersonnel;
  if (!personnel?.email || personnel.deleted) return null;
  const name =
    `${personnel.firstName ?? ''} ${personnel.lastName ?? ''}`.trim() ||
    personnel.email;
  return personRecipient({
    email: personnel.email,
    fname: personnel.firstName ?? undefined,
    lname: personnel.lastName ?? undefined,
    deleted: personnel.deleted,
  }) ?? { email: personnel.email, name };
}

export function auditorCertificateMatches(
  records: RecordLike[],
  rule: ReminderRuleView,
  from: number,
  to: number,
): ReminderMatch[] {
  if (rule.anchorKey !== 'expires_on') return [];
  const matches: ReminderMatch[] = [];
  for (const record of records) {
    if (record.deleted) continue;
    if (
      record.kind !== 'lead_auditor_certificate' &&
      record.kind !== 'auditor_certificate'
    ) {
      continue;
    }
    if (!rule.statusKeys.includes(AUDITOR_CERTIFICATE_REMINDER_STATUS)) continue;
    const anchorAt = timestampInWindow(record.expiresOn ?? null, from, to);
    if (anchorAt == null) continue;
    const recipient = auditorRecipient(record);
    const recipients = dedupeRecipients([recipient]);
    if (!recipients.length) continue;
    const personnelId = record.auditPersonnel?.id ?? record.id;
    matches.push({
      entityId: record.id,
      title: record.title?.trim() || 'Auditor certificate',
      linkPath: `/check/audits/settings?tab=2&personnel=${personnelId}`,
      anchorAt,
      recipients,
      ownerUserId: null,
      siteId: null,
    });
  }
  return matches;
}

@Injectable()
export class AuditorCertificateReminderSource implements ReminderSource {
  key = REMINDER_SOURCE.auditorCertificate;
  labelKey = 'reminders.sources.auditor_certificate';
  emailNoun = 'auditor certificate';
  anchors = [
    {
      key: 'expires_on',
      labelKey: 'reminders.anchors.expires_on',
      emailLabel: 'expiry date',
    },
  ];
  recipients = [{ key: 'auditor', labelKey: 'reminders.recipients.auditor' }];
  statuses = [
    {
      key: AUDITOR_CERTIFICATE_REMINDER_STATUS,
      labelKey: 'reminders.statuses.active',
    },
  ];
  defaultRecipientKeys = ['auditor'];
  defaultStatusKeys = [AUDITOR_CERTIFICATE_REMINDER_STATUS];

  constructor(
    @InjectRepository(AuditorCompetenceRecord)
    private readonly records: Repository<AuditorCompetenceRecord>,
  ) {}

  async findDue(
    rule: ReminderRuleView,
    from: number,
    to: number,
  ): Promise<ReminderMatch[]> {
    if (rule.anchorKey !== 'expires_on' || rule.statusKeys.length === 0) {
      return [];
    }
    if (!rule.recipientKeys.includes('auditor')) return [];
    const rows = await this.records
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.auditPersonnel', 'personnel')
      .where('r.deleted = :deleted', { deleted: false })
      .andWhere('r.kind IN (:...kinds)', {
        kinds: ['lead_auditor_certificate', 'auditor_certificate'],
      })
      .andWhere('r.expires_on IS NOT NULL')
      .getMany();
    return auditorCertificateMatches(rows, rule, from, to);
  }
}