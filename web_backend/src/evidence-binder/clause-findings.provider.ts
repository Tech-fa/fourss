export type OpenNonconformityRef = {
  id: string;
  title: string;
  status: string;
};

export type ClauseFindingsProvider = {
  openNonconformitiesByClause(
    clauseIds: string[],
    teamIds: number[],
  ): Promise<Map<string, OpenNonconformityRef[]>>;
};

let registered: ClauseFindingsProvider | null = null;

export function registerClauseFindingsProvider(
  provider: ClauseFindingsProvider,
): void {
  registered = provider;
}

export function getClauseFindingsProvider(): ClauseFindingsProvider | null {
  return registered;
}

export function resetClauseFindingsProviderForTests(): void {
  registered = null;
}