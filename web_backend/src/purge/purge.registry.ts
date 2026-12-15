import { EntityManager } from 'typeorm';

export type PurgeListQuery = {
  page: number;
  perPage: number;
  search?: string;
};

export type PurgeListItem = {
  id: string;
  title: string;
  updatedAt: number;
};

export type PurgeDefinition = {
  type: string;
  labelKey: string;
  permissionSubject: string;
  listDeleted: (query: PurgeListQuery) => Promise<{ items: PurgeListItem[]; total: number }>;
  purge: (
    ids: string[],
    manager: EntityManager,
  ) => Promise<{ files: string[]; titles: Map<string, string> }>;
  isSoftDeleted: (id: string) => Promise<boolean>;
};

export class PurgeRegistry {
  private static readonly defs = new Map<string, PurgeDefinition>();

  static register(def: PurgeDefinition): void {
    this.defs.set(def.type, def);
  }

  static get(type: string): PurgeDefinition | undefined {
    return this.defs.get(type);
  }

  static types(): PurgeDefinition[] {
    return [...this.defs.values()];
  }
}