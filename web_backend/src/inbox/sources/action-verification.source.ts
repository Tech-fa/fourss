import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ImmediateAction,
  ImmediateActionStatus,
} from '../../common/immediate-action.entity';
import type { InboxItem, InboxSourceContext } from '../inbox-source.registry';
import { clipInboxTitle, INBOX_ITEM_LIMIT } from '../inbox.util';

@Injectable()
export class ActionVerificationInboxSource {
  constructor(
    @InjectRepository(ImmediateAction)
    private readonly actions: Repository<ImmediateAction>,
  ) {}

  async itemsFor(userId: string, _ctx: InboxSourceContext): Promise<InboxItem[]> {
    const rows = await this.actions
      .createQueryBuilder('action')
      .where('action.verified_by_id = :userId', { userId })
      .andWhere('action.status = :status', {
        status: ImmediateActionStatus.READY_FOR_VERIFICATION,
      })
      .orderBy('action.createdAt', 'DESC')
      .take(INBOX_ITEM_LIMIT)
      .getMany();

    return rows.map((action) => ({
      type: 'action_verification',
      id: action.id,
      title: clipInboxTitle(action.description),
      context: null,
      route: `/tasks/immediate-actions/${action.id}`,
      dueDate: action.dueDate ?? null,
      status: action.status,
      createdAt: action.createdAt ?? null,
    }));
  }
}