import { Injectable, Logger } from '@nestjs/common';

export type ConsultationPeriodRecord = {
  id: string;
  createdAt: number;
  title?: string | null;
  link?: string;
};

export type ConsultationListInPeriodParams = {
  from: number;
  to: number;
  teamIds: number[];
  siteId?: string | null;
};

export type ConsultationRecordRegistration = {
  type: string;
  permissionSubject: string;
  teamOf: (recordId: string) => Promise<number | null>;
  title: (recordId: string) => Promise<string | null>;
  link: (recordId: string) => string;
  participationTracked?: boolean;
  listInPeriod: (
    params: ConsultationListInPeriodParams,
  ) => Promise<ConsultationPeriodRecord[]>;
};

@Injectable()
export class ConsultationRecordRegistry {
  private readonly logger = new Logger(ConsultationRecordRegistry.name);
  private readonly defs = new Map<string, ConsultationRecordRegistration>();

  register(def: ConsultationRecordRegistration): void {
    if (this.defs.has(def.type)) {
      throw new Error(`Consultation record type "${def.type}" is already registered`);
    }
    this.defs.set(def.type, def);
    this.logger.log(`Registered consultation parent type "${def.type}"`);
  }

  get(type: string): ConsultationRecordRegistration | undefined {
    return this.defs.get(type);
  }

  require(type: string): ConsultationRecordRegistration {
    const def = this.defs.get(type);
    if (!def) {
      throw new Error(`Unknown consultation record type "${type}"`);
    }
    return def;
  }

  list(): ConsultationRecordRegistration[] {
    return [...this.defs.values()].sort((a, b) => a.type.localeCompare(b.type));
  }

  participationTrackedTypes(): ConsultationRecordRegistration[] {
    return this.list().filter((d) => d.participationTracked);
  }
}