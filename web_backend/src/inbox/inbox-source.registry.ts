import { Injectable, Logger } from '@nestjs/common';

export type InboxKind =
  | 'action'
  | 'approval'
  | 'acknowledgement'
  | 'review'
  | 'training'
  | 'other';

export type InboxSourceContext = {
  now: number;
  daysSoon: number;
};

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
  kind: InboxKind;
  itemsFor: (userId: string, ctx: InboxSourceContext) => Promise<InboxItem[]>;
};

@Injectable()
export class InboxSourceRegistry {
  private readonly logger = new Logger(InboxSourceRegistry.name);
  private readonly sources = new Map<string, InboxSourceDefinition>();

  register(def: InboxSourceDefinition): void {
    if (this.sources.has(def.type)) {
      throw new Error(`Inbox source "${def.type}" is already registered`);
    }
    this.sources.set(def.type, def);
    this.logger.log(`Registered inbox source "${def.type}"`);
  }

  list(): InboxSourceDefinition[] {
    return [...this.sources.values()];
  }

  get(type: string): InboxSourceDefinition | undefined {
    return this.sources.get(type);
  }
}