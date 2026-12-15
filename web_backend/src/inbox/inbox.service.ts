import { Injectable, Logger } from '@nestjs/common';
import {
  InboxKind,
  InboxItem,
  InboxSourceContext,
  InboxSourceRegistry,
} from './inbox-source.registry';
import {
  DEFAULT_DAYS_SOON,
  resolveDaysSoon,
  taskDueUrgency,
} from '../user/user-linked-records';
import { InboxItemDto, InboxSummaryResponseDto } from './dtos';

export type InboxListFilters = {
  kind?: InboxKind;
  due?: 'overdue' | 'due_soon';
  daysSoon?: number;
  now?: number;
};

export type EnrichedInboxItem = InboxItemDto;

const URGENCY_RANK: Record<string, number> = {
  overdue: 0,
  due_soon: 1,
  scheduled: 2,
};

@Injectable()
export class InboxService {
  private readonly logger = new Logger(InboxService.name);

  constructor(private readonly sourceRegistry: InboxSourceRegistry) {}

  async list(
    userId: string,
    filters: InboxListFilters = {},
  ): Promise<EnrichedInboxItem[]> {
    const now = filters.now ?? Date.now();
    const daysSoon = resolveDaysSoon(filters.daysSoon ?? DEFAULT_DAYS_SOON);
    const ctx: InboxSourceContext = { now, daysSoon };

    const sources = this.sourceRegistry.list();
    const batches = await Promise.all(
      sources.map((source) =>
        this.safeSource(source.type, () => source.itemsFor(userId, ctx)),
      ),
    );

    let items: EnrichedInboxItem[] = [];
    for (let i = 0; i < sources.length; i++) {
      const source = sources[i];
      const raw = batches[i] ?? [];
      for (const item of raw) {
        const urgency = taskDueUrgency(item.dueDate, daysSoon, now);
        items.push({
          ...item,
          kind: source.kind,
          labelKey: source.labelKey,
          context: item.context ?? null,
          urgency,
        });
      }
    }

    if (filters.kind) {
      items = items.filter((item) => item.kind === filters.kind);
    }
    if (filters.due) {
      items = items.filter((item) => item.urgency === filters.due);
    }

    items.sort((a, b) => this.compareItems(a, b));
    return items;
  }

  async summary(
    userId: string,
    options: { daysSoon?: number; now?: number } = {},
  ): Promise<InboxSummaryResponseDto> {
    const items = await this.list(userId, {
      daysSoon: options.daysSoon,
      now: options.now,
    });
    let overdue = 0;
    let dueSoon = 0;
    for (const item of items) {
      if (item.urgency === 'overdue') overdue++;
      else if (item.urgency === 'due_soon') dueSoon++;
    }
    return { total: items.length, overdue, dueSoon };
  }

  registerSource(
    def: Parameters<InboxSourceRegistry['register']>[0],
  ): void {
    this.sourceRegistry.register(def);
  }

  private compareItems(a: EnrichedInboxItem, b: EnrichedInboxItem): number {
    const rankA = a.urgency ? (URGENCY_RANK[a.urgency] ?? 3) : 3;
    const rankB = b.urgency ? (URGENCY_RANK[b.urgency] ?? 3) : 3;
    if (rankA !== rankB) return rankA - rankB;

    if (rankA < 3) {
      const dueA = a.dueDate ?? Number.MAX_SAFE_INTEGER;
      const dueB = b.dueDate ?? Number.MAX_SAFE_INTEGER;
      if (dueA !== dueB) return dueA - dueB;
      return 0;
    }

    const createdA = a.createdAt ?? 0;
    const createdB = b.createdAt ?? 0;
    return createdB - createdA;
  }

  private async safeSource(
    label: string,
    fn: () => Promise<InboxItem[]>,
  ): Promise<InboxItem[]> {
    try {
      return await fn();
    } catch (error) {
      this.logger.warn(
        `Failed to load inbox source ${label}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return [];
    }
  }
}