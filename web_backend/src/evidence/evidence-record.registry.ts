import { Injectable, Logger } from '@nestjs/common';
import { RecordTextResult } from '../ai/record-text';

export type EvidenceVersionInfo = { id: string; label: string };

export type EvidenceRecordDefinition = {
  type: string;
  title: (recordId: string) => Promise<string | null>;
  date: (recordId: string) => Promise<number | null>;
  teamOf: (recordId: string) => Promise<number | null>;
  /** Batch team resolution; defaults to per-id teamOf when omitted. */
  teamsOf?: (ids: string[]) => Promise<Map<string, number | null>>;
  /** Batch evidence dates; defaults to per-id date when omitted. */
  datesOf?: (ids: string[]) => Promise<Map<string, number | null>>;
  defaultClauses: string[];
  permissionSubject: string;
  link: (recordId: string) => string;
  textOf?: (recordId: string) => Promise<RecordTextResult>;
  filesOf?: (recordId: string) => Promise<string[]>;
  versions?: {
    current: (recordId: string) => Promise<EvidenceVersionInfo | null>;
    get: (
      recordId: string,
      versionId: string,
    ) => Promise<EvidenceVersionInfo | null>;
  };
  listRecordIds?: () => Promise<string[]>;
};

@Injectable()
export class EvidenceRecordRegistry {
  private readonly logger = new Logger(EvidenceRecordRegistry.name);
  private readonly defs = new Map<string, EvidenceRecordDefinition>();

  register(def: EvidenceRecordDefinition): void {
    if (this.defs.has(def.type)) {
      throw new Error(`Evidence record type "${def.type}" is already registered`);
    }
    this.defs.set(def.type, def);
    this.logger.log(`Registered evidence record type "${def.type}"`);
  }

  get(type: string): EvidenceRecordDefinition | undefined {
    return this.defs.get(type);
  }

  require(type: string): EvidenceRecordDefinition {
    const def = this.defs.get(type);
    if (!def) {
      throw new Error(`Unknown evidence record type "${type}"`);
    }
    return def;
  }

  list(): EvidenceRecordDefinition[] {
    return [...this.defs.values()].sort((a, b) =>
      a.type.localeCompare(b.type),
    );
  }

  async teamsOf(
    type: string,
    ids: string[],
  ): Promise<Map<string, number | null>> {
    const def = this.require(type);
    if (ids.length === 0) {
      return new Map();
    }
    if (def.teamsOf) {
      return def.teamsOf(ids);
    }
    const map = new Map<string, number | null>();
    for (const id of ids) {
      map.set(id, await def.teamOf(id));
    }
    return map;
  }

  async datesOf(
    type: string,
    ids: string[],
  ): Promise<Map<string, number | null>> {
    const def = this.require(type);
    if (ids.length === 0) {
      return new Map();
    }
    if (def.datesOf) {
      return def.datesOf(ids);
    }
    const map = new Map<string, number | null>();
    for (const id of ids) {
      map.set(id, await def.date(id));
    }
    return map;
  }
}