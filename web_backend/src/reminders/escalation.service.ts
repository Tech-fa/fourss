import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { Site } from '../sites/entities/site.entity';
import { User } from '../user/user.entity';
import { ReminderEscalation } from './reminder-escalation.entity';
import { reminderHttpError } from './reminder.errors';
import {
  anchorDay,
  anchorWindow,
  asStringArray,
  ESCALATION_RECIPIENT_KEYS,
  type EscalationRecipientKey,
  escalationOverdueMessage,
  personRecipient,
  type ReminderMatch,
  type ReminderRecipient,
  type ReminderRuleView,
  type ReminderSource,
} from './reminder.logic';

export type EscalationView = {
  id: string;
  sourceKey: string;
  anchorKey: string;
  level: number;
  overdueDays: number;
  recipientKeys: EscalationRecipientKey[];
  statusKeys: string[];
  enabled: boolean;
};

export type EscalationInput = Omit<EscalationView, 'id'>;

export type EscalationDelivery = {
  escalation: EscalationView;
  match: ReminderMatch;
  anchorDay: string;
  message: string;
  recipients: ReminderRecipient[];
};

export type RecordEscalationDelivery = (
  escalationId: string,
  sourceKey: string,
  entityId: string,
  day: string,
) => Promise<boolean>;

@Injectable()
export class EscalationService {
  private readonly logger = new Logger(EscalationService.name);

  constructor(
    @InjectRepository(ReminderEscalation)
    private readonly escalations: Repository<ReminderEscalation>,
    @InjectRepository(User)
    private readonly users: Repository<User>,
    @InjectRepository(Site)
    private readonly sites: Repository<Site>,
  ) {}

  async list(): Promise<EscalationView[]> {
    const rows = await this.escalations.find({
      where: { deleted: false },
      order: { sourceKey: 'ASC', anchorKey: 'ASC', level: 'ASC' },
    });
    return rows.map((row) => this.toView(row));
  }

  async create(dto: EscalationInput, sources: ReminderSource[]): Promise<EscalationView> {
    const view = this.normalize(dto, '', sources);
    await this.assertLevelUnique(view);
    await this.assertLevelOrdering(view);
    const now = Date.now();
    const saved = await this.escalations.save(
      this.escalations.create({
        ...view,
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
        deleted: false,
      }),
    );
    return this.toView(saved);
  }

  async update(
    id: string,
    dto: EscalationInput,
    sources: ReminderSource[],
  ): Promise<EscalationView> {
    const existing = await this.findActive(id);
    const view = this.normalize(dto, id, sources);
    await this.assertLevelUnique(view);
    await this.assertLevelOrdering(view);
    existing.sourceKey = view.sourceKey;
    existing.anchorKey = view.anchorKey;
    existing.level = view.level;
    existing.overdueDays = view.overdueDays;
    existing.recipientKeys = view.recipientKeys;
    existing.statusKeys = view.statusKeys;
    existing.enabled = view.enabled;
    existing.updatedAt = Date.now();
    return this.toView(await this.escalations.save(existing));
  }

  async remove(id: string): Promise<{ id: string }> {
    const existing = await this.findActive(id);
    existing.deleted = true;
    existing.updatedAt = Date.now();
    await this.escalations.save(existing);
    return { id };
  }

  async collectDue(
    now: Date,
    sources: ReminderSource[],
    recordDelivery: RecordEscalationDelivery,
  ): Promise<EscalationDelivery[]> {
    const enabled = await this.escalations.find({
      where: { enabled: true, deleted: false },
    });
    const deliveries: EscalationDelivery[] = [];
    for (const row of enabled) {
      const escalation = this.toView(row);
      const source = sources.find((item) => item.key === escalation.sourceKey);
      if (!source) {
        this.logger.warn(
          `Escalation ${row.id} uses unknown source ${escalation.sourceKey}`,
        );
        continue;
      }
      const { from, to } = anchorWindow(
        now,
        escalation.overdueDays,
        'after',
      );
      const rule: ReminderRuleView = {
        id: escalation.id,
        sourceKey: escalation.sourceKey,
        anchorKey: escalation.anchorKey,
        offsetDays: escalation.overdueDays,
        direction: 'after',
        recipientKeys: source.defaultRecipientKeys,
        statusKeys: escalation.statusKeys,
        enabled: true,
      };
      const matches = await source.findDue(rule, from, to);
      const day = anchorDay(from);
      for (const match of matches) {
        const recorded = await recordDelivery(
          escalation.id,
          escalation.sourceKey,
          match.entityId,
          day,
        );
        if (!recorded) continue;
        const recipients = await this.resolveRecipients(
          escalation,
          match,
          recordDelivery,
          day,
        );
        if (!recipients.length) continue;
        const message = escalationOverdueMessage({
          emailNoun: source.emailNoun,
          title: match.title,
          overdueDays: escalation.overdueDays,
        });
        deliveries.push({
          escalation,
          match,
          anchorDay: day,
          message,
          recipients,
        });
      }
    }
    return deliveries;
  }

  private async resolveRecipients(
    escalation: EscalationView,
    match: ReminderMatch,
    _recordDelivery: RecordEscalationDelivery,
    _day: string,
  ): Promise<ReminderRecipient[]> {
    const ownerId = match.ownerUserId ?? null;
    const byEmail = new Map<string, ReminderRecipient>();
    const keys = escalation.recipientKeys;
    for (const key of keys) {
      const people = await this.peopleForKey(key, ownerId, match.siteId ?? null);
      for (const person of people) {
        const recipient = personRecipient(person);
        if (!recipient) continue;
        if (ownerId && recipient.userId === ownerId) continue;
        const emailKey = recipient.email.toLowerCase();
        if (!byEmail.has(emailKey)) {
          byEmail.set(emailKey, recipient);
        }
      }
    }
    return [...byEmail.values()];
  }

  private async peopleForKey(
    key: EscalationRecipientKey,
    ownerUserId: string | null,
    siteId: string | null,
  ): Promise<Array<User | null>> {
    if (key === 'manager') {
      if (!ownerUserId) return [];
      const owner = await this.users.findOne({
        where: { id: ownerUserId, deleted: false },
        select: ['id', 'managerId'],
      });
      if (!owner?.managerId) return [];
      const manager = await this.users.findOne({
        where: {
          id: owner.managerId,
          deleted: false,
          isActive: true,
        },
      });
      return manager ? [manager] : [];
    }
    if (key === 'site_owner') {
      if (!siteId) return [];
      const site = await this.sites.findOne({
        where: { id: siteId, deleted: false },
      });
      if (!site?.ownerUserId) return [];
      const owner = await this.users.findOne({
        where: {
          id: site.ownerUserId,
          deleted: false,
          isActive: true,
        },
      });
      return owner ? [owner] : [];
    }
    const top = await this.users.find({
      where: { isTopManagement: true, isActive: true, deleted: false },
    });
    return top;
  }

  private normalize(
    dto: EscalationInput,
    id: string,
    sources: ReminderSource[],
  ): EscalationView {
    const source = sources.find((item) => item.key === dto.sourceKey);
    if (!source) {
      throw new BadRequestException(reminderHttpError('REMINDER_002'));
    }
    if (!source.anchors.some((anchor) => anchor.key === dto.anchorKey)) {
      throw new BadRequestException(reminderHttpError('REMINDER_002'));
    }
    if (dto.overdueDays < 1) {
      throw new BadRequestException(reminderHttpError('REMINDER_003'));
    }
    const recipientKeys = [...new Set(dto.recipientKeys)];
    if (!recipientKeys.length) {
      throw new BadRequestException(reminderHttpError('REMINDER_008'));
    }
    if (
      recipientKeys.some(
        (key) => !ESCALATION_RECIPIENT_KEYS.includes(key as EscalationRecipientKey),
      )
    ) {
      throw new BadRequestException(reminderHttpError('REMINDER_001'));
    }
    const statusKeys = [...new Set(dto.statusKeys)];
    if (!statusKeys.length) {
      throw new BadRequestException(reminderHttpError('REMINDER_007'));
    }
    if (
      statusKeys.some(
        (key) => !source.statuses.some((status) => status.key === key),
      )
    ) {
      throw new BadRequestException(reminderHttpError('REMINDER_007'));
    }
    if (dto.level !== 1 && dto.level !== 2) {
      throw new BadRequestException(reminderHttpError('REMINDER_003'));
    }
    return {
      id,
      sourceKey: dto.sourceKey,
      anchorKey: dto.anchorKey,
      level: dto.level,
      overdueDays: dto.overdueDays,
      recipientKeys: recipientKeys as EscalationRecipientKey[],
      statusKeys,
      enabled: dto.enabled,
    };
  }

  private async assertLevelUnique(view: EscalationView): Promise<void> {
    const existing = await this.escalations.find({
      where: {
        sourceKey: view.sourceKey,
        anchorKey: view.anchorKey,
        level: view.level,
        deleted: false,
      },
    });
    const duplicate = existing.some((row) => row.id !== view.id);
    if (duplicate) {
      throw new BadRequestException(reminderHttpError('REMINDER_006'));
    }
  }

  private async assertLevelOrdering(view: EscalationView): Promise<void> {
    if (view.level !== 2) return;
    const levelOne = await this.escalations.findOne({
      where: {
        sourceKey: view.sourceKey,
        anchorKey: view.anchorKey,
        level: 1,
        deleted: false,
      },
    });
    if (levelOne && view.overdueDays <= Number(levelOne.overdueDays)) {
      throw new BadRequestException(reminderHttpError('REMINDER_004'));
    }
    if (view.id) {
      const otherLevelTwo = await this.escalations.find({
        where: {
          sourceKey: view.sourceKey,
          anchorKey: view.anchorKey,
          level: 2,
          deleted: false,
        },
      });
      for (const row of otherLevelTwo) {
        if (row.id === view.id) continue;
        if (view.overdueDays <= Number(row.overdueDays)) {
          throw new BadRequestException(reminderHttpError('REMINDER_004'));
        }
      }
    }
  }

  private async findActive(id: string): Promise<ReminderEscalation> {
    const row = await this.escalations.findOne({
      where: { id, deleted: false },
    });
    if (!row) throw new NotFoundException(reminderHttpError('REMINDER_005'));
    return row;
  }

  private toView(row: ReminderEscalation): EscalationView {
    return {
      id: row.id,
      sourceKey: row.sourceKey,
      anchorKey: row.anchorKey,
      level: Number(row.level),
      overdueDays: Number(row.overdueDays),
      recipientKeys: asStringArray(row.recipientKeys) as EscalationRecipientKey[],
      statusKeys: asStringArray(row.statusKeys),
      enabled: Boolean(row.enabled),
    };
  }
}