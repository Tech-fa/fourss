import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RiskAssessment } from '../../risk/entities/risk-assessment.entity';
import {
  dedupeRecipients,
  personRecipient,
  REMINDER_SOURCE,
  timestampInWindow,
  type ReminderMatch,
  type ReminderRuleView,
  type ReminderSource,
} from '../reminder.logic';

export const RISK_ASSESSMENT_REMINDER_STATUS = 'active';

const ANCHORS = {
  next_review_date: 'nextReviewDate',
} as const;

type AssessmentLike = {
  id: string;
  name?: string | null;
  deleted?: boolean;
  teamId?: number;
  siteId?: string | null;
  createdById?: string;
  createdBy?: {
    id?: string;
    email?: string | null;
    fname?: string | null;
    lname?: string | null;
    deleted?: boolean;
  } | null;
  nextReviewDate?: number | string | null;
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

export function riskAssessmentMatches(
  assessments: AssessmentLike[],
  rule: ReminderRuleView,
  from: number,
  to: number,
): ReminderMatch[] {
  const anchor = ANCHORS[rule.anchorKey as keyof typeof ANCHORS];
  if (!anchor) return [];
  const matches: ReminderMatch[] = [];
  for (const assessment of assessments) {
    if (assessment.deleted) continue;
    if (!rule.statusKeys.includes(RISK_ASSESSMENT_REMINDER_STATUS)) continue;
    const anchorAt = timestampInWindow(assessment[anchor], from, to);
    if (anchorAt == null) continue;
    const recipients = rule.recipientKeys.includes('team')
      ? dedupeRecipients(
          (assessment.team?.members ?? []).map((member) =>
            personRecipient(member?.user ?? undefined),
          ),
        )
      : [];
    if (!recipients.length) continue;
    matches.push({
      entityId: assessment.id,
      title: assessment.name?.trim() || 'Risk assessment',
      linkPath: `/plan/risk-management/assessments/${assessment.id}`,
      anchorAt,
      recipients,
      ownerUserId:
        assessment.createdBy?.id ?? assessment.createdById ?? null,
      siteId: assessment.siteId ?? null,
    });
  }
  return matches;
}

@Injectable()
export class RiskAssessmentReminderSource implements ReminderSource {
  key = REMINDER_SOURCE.riskAssessment;
  labelKey = 'reminders.sources.risk_assessment';
  emailNoun = 'risk assessment';
  anchors = [
    {
      key: 'next_review_date',
      labelKey: 'reminders.anchors.next_review_date',
      emailLabel: 'next review date',
    },
  ];
  recipients = [{ key: 'team', labelKey: 'reminders.recipients.team' }];
  statuses = [
    {
      key: RISK_ASSESSMENT_REMINDER_STATUS,
      labelKey: 'reminders.statuses.active',
    },
  ];
  defaultRecipientKeys = ['team'];
  defaultStatusKeys = [RISK_ASSESSMENT_REMINDER_STATUS];

  constructor(
    @InjectRepository(RiskAssessment)
    private readonly assessments: Repository<RiskAssessment>,
  ) {}

  async findDue(
    rule: ReminderRuleView,
    from: number,
    to: number,
  ): Promise<ReminderMatch[]> {
    const anchor = ANCHORS[rule.anchorKey as keyof typeof ANCHORS];
    if (!anchor || rule.statusKeys.length === 0) return [];
    const rows = await this.assessments
      .createQueryBuilder('assessment')
      .leftJoinAndSelect('assessment.team', 'team')
      .leftJoinAndSelect('team.members', 'member')
      .leftJoinAndSelect('member.user', 'user')
      .leftJoinAndSelect('assessment.createdBy', 'createdBy')
      .where('assessment.deleted = :deleted', { deleted: false })
      .andWhere(`assessment.${anchor} BETWEEN :from AND :to`, { from, to })
      .getMany();
    return riskAssessmentMatches(rows, rule, from, to);
  }
}