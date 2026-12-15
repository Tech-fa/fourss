import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ActionChangeRequest,
  ActionChangeRequestStatus,
} from '../../common/actions/action-change-request.entity';
import type { InboxItem, InboxSourceContext } from '../inbox-source.registry';
import { clipInboxTitle, INBOX_ITEM_LIMIT } from '../inbox.util';
import { ImmediateAction } from '../../common/immediate-action.entity';

@Injectable()
export class ActionChangeRequestInboxSource {
  constructor(
    @InjectRepository(ActionChangeRequest)
    private readonly requests: Repository<ActionChangeRequest>,
  ) {}

  async itemsFor(userId: string, _ctx: InboxSourceContext): Promise<InboxItem[]> {
    const rows = await this.requests.find({
      where: {
        status: ActionChangeRequestStatus.PENDING,
        deleted: false,
      },
      relations: ['action', 'action.createdBy', 'action.verifiedBy'],
      order: { createdAt: 'DESC' },
      take: INBOX_ITEM_LIMIT,
    });

    const items: InboxItem[] = [];
    for (const request of rows) {
      const deciderId = this.deciderId(request.action);
      if (!deciderId || deciderId !== userId) continue;
      const action = request.action;
      items.push({
        type: 'action_change_request',
        id: request.id,
        title: clipInboxTitle(action?.description),
        context: request.type,
        route: `/tasks/immediate-actions/${action.id}`,
        dueDate: action.dueDate ?? null,
        status: request.status,
        createdAt: request.createdAt ?? null,
      });
    }
    return items;
  }

  private deciderId(action: ImmediateAction): string | null {
    const verifier = action.verifiedBy as { id?: string } | undefined;
    if (verifier?.id) return verifier.id;
    const created = action.createdBy as { id?: string } | undefined;
    return created?.id ?? null;
  }
}