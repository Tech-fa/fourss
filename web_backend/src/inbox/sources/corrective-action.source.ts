import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NCCorrectiveAction,
  NCCorrectiveActionStatus,
} from '../../non-conformities/entities/nc-corrective-action.entity';
import type { InboxItem, InboxSourceContext } from '../inbox-source.registry';
import { clipInboxTitle, INBOX_ITEM_LIMIT } from '../inbox.util';

@Injectable()
export class CorrectiveActionInboxSource {
  constructor(
    @InjectRepository(NCCorrectiveAction)
    private readonly actions: Repository<NCCorrectiveAction>,
  ) {}

  async itemsFor(userId: string, _ctx: InboxSourceContext): Promise<InboxItem[]> {
    const rows = await this.actions.find({
      where: {
        assignedToId: userId,
        status: NCCorrectiveActionStatus.OPEN,
        deleted: false,
      },
      relations: ['nonConformity'],
      order: { createdAt: 'DESC' },
      take: INBOX_ITEM_LIMIT,
    });

    return rows.map((action) => ({
      type: 'corrective_action',
      id: action.id,
      title: clipInboxTitle(action.title),
      context: action.nonConformity?.problemStatement
        ? clipInboxTitle(action.nonConformity.problemStatement)
        : null,
      route: `/tasks/corrective-actions/${action.id}`,
      dueDate: action.dueDate ?? null,
      status: action.status,
      createdAt: action.createdAt ?? null,
    }));
  }
}