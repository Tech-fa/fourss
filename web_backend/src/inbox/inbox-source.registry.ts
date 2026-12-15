import { Injectable, Logger } from '@nestjs/common';

export type InboxItemKind =
  | 'action'
  | 'approval'
  | 'acknowledgement'
  | 'review'
  | 'training'
  | 'other';

export type InboxItem = {
  type: string;
  id: string;
  title: string;
  context?: string | null;
  route: string;
  dueDate: number | null;
  status: string | null;
  createdAt: number | null;
};

export type InboxSourceDefinition = {
  type: string;
  labelKey: string;
  kind: InboxItemKind;
  itemsFor: (
    userId: string,
    ctx: { now: number; daysSoon: number },
  ) => Promise<InboxItem[]>;
};

@Injectable()
export class InboxSourceRegistry {
  private readonly logger = new Logger(InboxSourceRegistry.name);
  private readonly sources = new Map<string, InboxSourceDefinition>();

  register(definition: InboxSourceDefinition): void {
    if (this.sources.has(definition.type)) {
      this.logger.warn(`Inbox source ${definition.type} replaced`);
    }
    this.sources.set(definition.type, definition);
  }

  list(): InboxSourceDefinition[] {
    return [...this.sources.values()];
  }

  get(type: string): InboxSourceDefinition | undefined {
    return this.sources.get(type);
  }
}