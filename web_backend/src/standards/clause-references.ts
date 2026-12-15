import { Injectable, Logger } from '@nestjs/common';

export type ClauseReferenceItem = { id: string; title: string };

export type ClauseReferenceProvider = {
  type: string;
  labelKey: string;
  countByClause: (clauseIds: string[]) => Promise<Map<string, number>>;
  listByClause: (clauseId: string) => Promise<ClauseReferenceItem[]>;
  remap: (
    fromClauseId: string,
    toClauseId: string,
    userId: string,
  ) => Promise<number>;
};

@Injectable()
export class ClauseReferenceRegistry {
  private readonly logger = new Logger(ClauseReferenceRegistry.name);
  private readonly providers = new Map<string, ClauseReferenceProvider>();

  register(provider: ClauseReferenceProvider): void {
    if (this.providers.has(provider.type)) {
      throw new Error(
        `Clause reference provider "${provider.type}" is already registered`,
      );
    }
    this.providers.set(provider.type, provider);
    this.logger.log(
      `Registered clause reference provider "${provider.type}"`,
    );
  }

  list(): ClauseReferenceProvider[] {
    return [...this.providers.values()];
  }

  types(): string[] {
    return [...this.providers.keys()].sort();
  }

  get(type: string): ClauseReferenceProvider | undefined {
    return this.providers.get(type);
  }

  async countByClause(
    clauseIds: string[],
  ): Promise<Map<string, Record<string, number>>> {
    const result = new Map<string, Record<string, number>>();
    for (const id of clauseIds) {
      result.set(id, {});
    }
    for (const provider of this.providers.values()) {
      const counts = await provider.countByClause(clauseIds);
      for (const id of clauseIds) {
        const row = result.get(id)!;
        row[provider.type] = counts.get(id) ?? 0;
      }
    }
    return result;
  }

  async remapAll(
    fromClauseId: string,
    toClauseId: string,
    userId: string,
  ): Promise<Record<string, number>> {
    const moved: Record<string, number> = {};
    for (const provider of this.providers.values()) {
      moved[provider.type] = await provider.remap(
        fromClauseId,
        toClauseId,
        userId,
      );
    }
    return moved;
  }
}