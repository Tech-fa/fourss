import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActionParentRegistry } from '../../common/actions/action-parent.registry';
import {
  ImmediateAction,
  ImmediateActionStatus,
} from '../../common/immediate-action.entity';
import type { InboxItem, InboxSourceContext } from '../inbox-source.registry';
import { clipInboxTitle, INBOX_ITEM_LIMIT } from '../inbox.util';

@Injectable()
export class ActionInboxSource {
  constructor(
    @InjectRepository(ImmediateAction)
    private readonly actions: Repository<ImmediateAction>,
    private readonly parentRegistry: ActionParentRegistry,
  ) {}

  async itemsFor(userId: string, _ctx: InboxSourceContext): Promise<InboxItem[]> {
    const rows = await this.actions
      .createQueryBuilder('action')
      .leftJoin('action.nc', 'nc')
      .addSelect(['nc.id'])
      .where('action.assigned_to_id = :userId', { userId })
      .andWhere('action.status IN (:...statuses)', {
        statuses: [ImmediateActionStatus.OPEN, ImmediateActionStatus.REJECTED],
      })
      .orderBy('action.createdAt', 'DESC')
      .take(INBOX_ITEM_LIMIT)
      .getMany();

    const items: InboxItem[] = [];
    for (const action of rows) {
      const parentType = action.riskId ? 'risk' : 'nc';
      const parentId = action.riskId
        ? action.riskId
        : action.nc?.id ?? null;
      if (!parentId) continue;

      const def = this.parentRegistry.get(parentType);
      if (!def) continue;

      const title = await def.title(parentId);
      if (title == null) continue;

      items.push({
        type: 'action',
        id: action.id,
        title: clipInboxTitle(action.description),
        context: title,
        route: `/tasks/immediate-actions/${action.id}`,
        dueDate: action.dueDate ?? null,
        status: action.status,
        createdAt: action.createdAt ?? null,
      });
    }
    return items;
  }
}