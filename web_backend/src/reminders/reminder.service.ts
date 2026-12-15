import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { EmailType } from '../common/dto';
import { EmailService } from '../common/email.service';
import { PaginatedResponse, PaginationDto } from '../common/pagination';
import { UserNotificationService } from '../notification/user-notification.service';
import { QueuePublisher } from '../queue/queue.publisher';
import { User } from '../user/user.entity';
import { UsersService } from '../user/user.service';
import {
  buildDigestEmailBody,
  DigestCollector,
  digestEmailSubject,
} from './digest';
import { EscalationService, type EscalationDelivery } from './escalation.service';
import { ReminderDelivery } from './reminder-delivery.entity';
import { ReminderRule } from './reminder-rule.entity';
import { ReminderSend } from './reminder-send.entity';
import {
  absoluteLink,
  anchorDay,
  anchorWindow,
  asStringArray,
  isDuplicateKeyError,
  REMINDER_NOTIFICATION_SUBJECT,
  reminderMessage,
  sameMembers,
  type ReminderDirection,
  type ReminderMatch,
  type ReminderRecipient,
  type ReminderRuleView,
  type ReminderSendChannel,
  type ReminderSendKind,
  type ReminderSource,
} from './reminder.logic';

export const REMINDER_SOURCES = 'REMINDER_SOURCES';

type ReminderRuleInput = {
  sourceKey: string;
  anchorKey: string;
  offsetDays: number;
  direction: ReminderDirection;
  recipientKeys: string[];
  statusKeys: string[];
  enabled: boolean;
};

export type SentLogQuery = {
  source?: string;
  recipient?: string;
  kind?: ReminderSendKind;
  from?: number;
  to?: number;
  page?: number;
  perPage?: number;
};

@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(
    @InjectRepository(ReminderRule)
    private readonly rules: Repository<ReminderRule>,
    @InjectRepository(ReminderDelivery)
    private readonly deliveries: Repository<ReminderDelivery>,
    @InjectRepository(ReminderSend)
    private readonly sends: Repository<ReminderSend>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @Inject(REMINDER_SOURCES)
    private readonly sources: ReminderSource[],
    private readonly queuePublisher: QueuePublisher,
    private readonly userNotifications: UserNotificationService,
    private readonly usersService: UsersService,
    private readonly escalations: EscalationService,
    private readonly emailService: EmailService,
  ) {}

  getCatalog() {
    return {
      sources: this.sources.map((source) => ({
        key: source.key,
        labelKey: source.labelKey,
        anchors: source.anchors.map(({ key, labelKey }) => ({ key, labelKey })),
        recipients: source.recipients,
        statuses: source.statuses,
        defaultRecipientKeys: source.defaultRecipientKeys,
        defaultStatusKeys: source.defaultStatusKeys,
      })),
    };
  }

  async list(): Promise<ReminderRuleView[]> {
    const rules = await this.rules.find({
      where: { deleted: false },
      order: { createdAt: 'ASC' },
    });
    return rules.map((rule) => this.toView(rule));
  }

  async create(dto: ReminderRuleInput): Promise<ReminderRuleView> {
    const view = this.normalize(dto);
    await this.assertUnique(view);
    const now = Date.now();
    const saved = await this.rules.save(
      this.rules.create({
        ...view,
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return this.toView(saved);
  }

  async update(id: string, dto: ReminderRuleInput): Promise<ReminderRuleView> {
    const existing = await this.findActive(id);
    const view = this.normalize(dto, id);
    await this.assertUnique(view);
    existing.sourceKey = view.sourceKey;
    existing.anchorKey = view.anchorKey;
    existing.offsetDays = view.offsetDays;
    existing.direction = view.direction;
    existing.recipientKeys = view.recipientKeys;
    existing.statusKeys = view.statusKeys;
    existing.enabled = view.enabled;
    existing.updatedAt = Date.now();
    return this.toView(await this.rules.save(existing));
  }

  async remove(id: string): Promise<{ id: string }> {
    const existing = await this.findActive(id);
    existing.deleted = true;
    existing.updatedAt = Date.now();
    await this.rules.save(existing);
    return { id };
  }

  async listSent(query: SentLogQuery): Promise<PaginatedResponse<ReminderSend>> {
    const page = Math.max(1, Number(query.page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(query.perPage) || 25));
    const qb = this.sends.createQueryBuilder('send').orderBy('send.sentAt', 'DESC');
    if (query.source) {
      qb.andWhere('send.sourceKey = :source', { source: query.source });
    }
    if (query.recipient) {
      qb.andWhere(
        '(send.recipientUserId = :recipient OR send.recipientEmail = :recipient)',
        { recipient: query.recipient },
      );
    }
    if (query.kind) {
      qb.andWhere('send.kind = :kind', { kind: query.kind });
    }
    if (query.from) {
      qb.andWhere('send.sentAt >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('send.sentAt <= :to', { to: query.to });
    }
    const [data, totalCount] = await qb
      .take(perPage)
      .skip((page - 1) * perPage)
      .getManyAndCount();
    return { data, totalCount, perPage, currentPage: page };
  }

  async sendDueReminders(now = new Date()): Promise<number> {
    const digest = new DigestCollector();
    const deliveryPrefs = await this.loadDeliveryPreferences();
    let queued = 0;
    const rules = await this.rules.find({
      where: { enabled: true, deleted: false },
    });
    for (const rule of rules) {
      const view = this.toView(rule);
      const source = this.sources.find((item) => item.key === view.sourceKey);
      if (!source) {
        this.logger.warn(
          `Reminder rule ${rule.id} uses unknown source ${view.sourceKey}`,
        );
        continue;
      }
      const { from, to } = anchorWindow(now, view.offsetDays, view.direction);
      const matches = await source.findDue(view, from, to);
      const day = anchorDay(from);
      for (const match of matches) {
        if (!match.recipients.length) continue;
        const recorded = await this.recordDelivery(
          rule.id,
          view.sourceKey,
          match.entityId,
          day,
        );
        if (!recorded) continue;
        const deliveryId = await this.findDeliveryId(
          rule.id,
          match.entityId,
          day,
        );
        const message = this.ruleMessage(source, view, match);
        queued += await this.deliverReminder({
          kind: 'reminder',
          ruleId: rule.id,
          escalationId: null,
          escalationLevel: null,
          sourceKey: view.sourceKey,
          match,
          anchorDay: day,
          message,
          deliveryId,
          digest,
          deliveryPrefs,
        });
      }
    }
    const escalationItems = await this.escalations.collectDue(
      now,
      this.sources,
      (escalationId, sourceKey, entityId, day) =>
        this.recordDelivery(escalationId, sourceKey, entityId, day),
    );
    for (const item of escalationItems) {
      const deliveryId = await this.findDeliveryId(
        item.escalation.id,
        item.match.entityId,
        item.anchorDay,
      );
      queued += await this.deliverReminder({
        kind: 'escalation',
        ruleId: null,
        escalationId: item.escalation.id,
        escalationLevel: item.escalation.level,
        sourceKey: item.escalation.sourceKey,
        match: item.match,
        anchorDay: item.anchorDay,
        message: item.message,
        deliveryId,
        digest,
        deliveryPrefs,
        recipients: item.recipients,
      });
    }
  queued += await this.flushDigests(now, digest, deliveryPrefs);
    return queued;
  }

  private async flushDigests(
    now: Date,
    digest: DigestCollector,
    deliveryPrefs: Map<string, 'immediate' | 'daily_digest'>,
  ): Promise<number> {
    let count = 0;
    const locales = await this.usersService.findLocalesByIds(
      digest.entries().map(([userId]) => userId),
    );
    for (const [userId, items] of digest.entries()) {
      const user = await this.users.findOne({
        where: { id: userId, deleted: false },
      });
      if (!user?.email) continue;
      const locale = locales[userId] || user.locale || 'en';
      const link = absoluteLink('/tasks');
      const fullBody = buildDigestEmailBody(items);
      const message = this.emailService.shouldUseMinimalEmailBodies()
        ? `${this.emailService.minimalReminderMessage(locale)}\n\n${items.length}\n${link}`
        : fullBody;
      const replaceString = this.emailService.buildReminderReplaceString({
        name: `${user.fname} ${user.lname}`,
        message,
        link,
        lang: locale,
      });
      this.queuePublisher.sendEmail({
        to: user.email,
        type: EmailType.NOTIFICATION,
        subject: digestEmailSubject(now, locale),
        replaceString,
      });
      count += 1;
    }
    void deliveryPrefs;
    return count;
  }

  private async deliverReminder(input: {
    kind: ReminderSendKind;
    ruleId: string | null;
    escalationId: string | null;
    escalationLevel: number | null;
    sourceKey: string;
    match: ReminderMatch;
    anchorDay: string;
    message: string;
    deliveryId: string | null;
    digest: DigestCollector;
    deliveryPrefs: Map<string, 'immediate' | 'daily_digest'>;
    recipients?: ReminderRecipient[];
  }): Promise<number> {
    let count = 0;
    const emailed = new Set<string>();
    const targetRecipients = input.recipients ?? input.match.recipients;
    for (const recipient of targetRecipients) {
      const emailKey = recipient.email.toLowerCase();
      if (recipient.userId) {
        await this.userNotifications.create(recipient.userId, {
          title: 'Reminder',
          message: input.message,
          link: input.match.linkPath,
          subject: REMINDER_NOTIFICATION_SUBJECT,
        });
        await this.logSend({
          deliveryId: input.deliveryId,
          ruleId: input.ruleId,
          escalationId: input.escalationId,
          sourceKey: input.sourceKey,
          entityId: input.match.entityId,
          titleSnapshot: input.match.title,
          recipientUserId: recipient.userId,
          recipientEmail: recipient.email,
          channel: 'in_app',
          kind: input.kind,
          escalationLevel: input.escalationLevel,
          anchorDay: input.anchorDay,
        });
        count += 1;
        const pref =
          input.deliveryPrefs.get(recipient.userId) ?? 'immediate';
        if (pref === 'daily_digest') {
          input.digest.add(recipient.userId, {
            title: input.match.title,
            linkPath: input.match.linkPath,
            message: input.message,
          });
          await this.logSend({
            deliveryId: input.deliveryId,
            ruleId: input.ruleId,
            escalationId: input.escalationId,
            sourceKey: input.sourceKey,
            entityId: input.match.entityId,
            titleSnapshot: input.match.title,
            recipientUserId: recipient.userId,
            recipientEmail: recipient.email,
            channel: 'digest',
            kind: input.kind,
            escalationLevel: input.escalationLevel,
            anchorDay: input.anchorDay,
          });
          count += 1;
          continue;
        }
      }
      if (emailed.has(emailKey)) continue;
      emailed.add(emailKey);
      const link = absoluteLink(input.match.linkPath);
      const locale = recipient.userId
        ? (await this.usersService.findLocalesByIds([recipient.userId]))[recipient.userId]
        : 'en';
      const replaceString = this.emailService.buildReminderReplaceString({
        name: recipient.name,
        message: input.message,
        link,
        lang: locale || 'en',
      });
      const subject = this.emailService.shouldUseMinimalEmailBodies()
        ? input.kind === 'escalation'
          ? 'Escalation reminder'
          : 'Reminder'
        : input.kind === 'escalation'
          ? `Escalation: ${input.match.title}`
          : `Reminder: ${input.match.title}`;
      this.queuePublisher.sendEmail({
        to: recipient.email,
        type: EmailType.NOTIFICATION,
        subject,
        replaceString,
      });
      await this.logSend({
        deliveryId: input.deliveryId,
        ruleId: input.ruleId,
        escalationId: input.escalationId,
        sourceKey: input.sourceKey,
        entityId: input.match.entityId,
        titleSnapshot: input.match.title,
        recipientUserId: recipient.userId ?? null,
        recipientEmail: recipient.email,
        channel: 'email',
        kind: input.kind,
        escalationLevel: input.escalationLevel,
        anchorDay: input.anchorDay,
      });
      count += 1;
    }
    return count;
  }

  private ruleMessage(
    source: ReminderSource,
    rule: ReminderRuleView,
    match: ReminderMatch,
  ): string {
    const anchor = source.anchors.find((item) => item.key === rule.anchorKey);
    return reminderMessage({
      emailNoun: source.emailNoun,
      title: match.title,
      anchorLabel: anchor?.emailLabel ?? rule.anchorKey,
      offsetDays: rule.offsetDays,
      direction: rule.direction,
      anchorAt: match.anchorAt,
    });
  }

  private async logSend(input: {
    deliveryId: string | null;
    ruleId: string | null;
    escalationId: string | null;
    sourceKey: string;
    entityId: string;
    titleSnapshot: string;
    recipientUserId: string | null;
    recipientEmail: string;
    channel: ReminderSendChannel;
    kind: ReminderSendKind;
    escalationLevel: number | null;
    anchorDay: string;
  }): Promise<void> {
    await this.sends.insert({
      id: randomUUID(),
      deliveryId: input.deliveryId,
      ruleId: input.ruleId,
      escalationId: input.escalationId,
      sourceKey: input.sourceKey,
      entityId: input.entityId,
      titleSnapshot: input.titleSnapshot.slice(0, 255),
      recipientUserId: input.recipientUserId,
      recipientEmail: input.recipientEmail,
      channel: input.channel,
      kind: input.kind,
      escalationLevel: input.escalationLevel,
      anchorDay: input.anchorDay,
      sentAt: Date.now(),
    });
  }

  private async findDeliveryId(
    ruleId: string,
    entityId: string,
    day: string,
  ): Promise<string | null> {
    const row = await this.deliveries.findOne({
      where: { ruleId, entityId, anchorDay: day },
    });
    return row?.id ?? null;
  }

  private async loadDeliveryPreferences(): Promise<
    Map<string, 'immediate' | 'daily_digest'>
  > {
    const rows = await this.users.find({
      where: { deleted: false },
      select: ['id', 'reminderDelivery'],
    });
    return new Map(
      rows.map((user) => [user.id, user.reminderDelivery ?? 'immediate']),
    );
  }

  private async recordDelivery(
    ruleId: string,
    sourceKey: string,
    entityId: string,
    day: string,
  ): Promise<boolean> {
    const existing = await this.deliveries.findOne({
      where: { ruleId, entityId, anchorDay: day },
    });
    if (existing) return false;
    try {
      await this.deliveries.insert({
        id: randomUUID(),
        ruleId,
        sourceKey,
        entityId,
        anchorDay: day,
        sentAt: Date.now(),
      });
      return true;
    } catch (error) {
      if (isDuplicateKeyError(error)) return false;
      throw error;
    }
  }

  private async findActive(id: string): Promise<ReminderRule> {
    const rule = await this.rules.findOne({ where: { id, deleted: false } });
    if (!rule) throw new NotFoundException('Reminder rule not found');
    return rule;
  }

  private normalize(dto: ReminderRuleInput, id = ''): ReminderRuleView {
    const source = this.sources.find((item) => item.key === dto.sourceKey);
    if (!source) throw new BadRequestException('Unknown reminder record type');
    if (!source.anchors.some((anchor) => anchor.key === dto.anchorKey)) {
      throw new BadRequestException('Unknown reminder date');
    }
    const recipientKeys = [...new Set(dto.recipientKeys)];
    if (
      recipientKeys.some(
        (key) => !source.recipients.some((recipient) => recipient.key === key),
      )
    ) {
      throw new BadRequestException('Unknown reminder recipient');
    }
    const statusKeys = [...new Set(dto.statusKeys)];
    if (
      statusKeys.some(
        (key) => !source.statuses.some((status) => status.key === key),
      )
    ) {
      throw new BadRequestException('Unknown reminder status');
    }
    return {
      id,
      sourceKey: dto.sourceKey,
      anchorKey: dto.anchorKey,
      offsetDays: dto.offsetDays,
      direction: dto.offsetDays === 0 ? 'before' : dto.direction,
      recipientKeys,
      statusKeys,
      enabled: dto.enabled,
    };
  }

  private async assertUnique(view: ReminderRuleView): Promise<void> {
    const existing = await this.rules.find({
      where: { sourceKey: view.sourceKey, deleted: false },
    });
    const duplicate = existing.some(
      (rule) =>
        rule.id !== view.id &&
        rule.anchorKey === view.anchorKey &&
        Number(rule.offsetDays) === view.offsetDays &&
        (view.offsetDays === 0 || rule.direction === view.direction) &&
        sameMembers(asStringArray(rule.recipientKeys), view.recipientKeys) &&
        sameMembers(asStringArray(rule.statusKeys), view.statusKeys),
    );
    if (duplicate) {
      throw new BadRequestException(
        'A reminder with these settings already exists',
      );
    }
  }

  private toView(rule: ReminderRule): ReminderRuleView {
    return {
      id: rule.id,
      sourceKey: rule.sourceKey,
      anchorKey: rule.anchorKey,
      offsetDays: Number(rule.offsetDays),
      direction: rule.direction,
      recipientKeys: asStringArray(rule.recipientKeys),
      statusKeys: asStringArray(rule.statusKeys),
      enabled: Boolean(rule.enabled),
    };
  }
}