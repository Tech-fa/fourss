import { Injectable, Logger } from '@nestjs/common';

export type LegalLinkDefinition = {
  type: string;
  permissionSubject: string;
  teamOf: (recordId: string) => Promise<number[] | null>;
  title: (recordId: string) => Promise<string | null>;
  link: (recordId: string) => string | Promise<string>;
};

@Injectable()
export class LegalLinkRegistry {
  private readonly logger = new Logger(LegalLinkRegistry.name);
  private readonly defs = new Map<string, LegalLinkDefinition>();

  register(def: LegalLinkDefinition): void {
    if (this.defs.has(def.type)) {
      throw new Error(`Legal link type "${def.type}" is already registered`);
    }
    this.defs.set(def.type, def);
    this.logger.log(`Registered legal link type "${def.type}"`);
  }

  get(type: string): LegalLinkDefinition | undefined {
    return this.defs.get(type);
  }

  require(type: string): LegalLinkDefinition {
    const def = this.defs.get(type);
    if (!def) {
      throw new Error(`Unknown legal link type "${type}"`);
    }
    return def;
  }

  listTypes(): string[] {
    return [...this.defs.keys()].sort();
  }
}

export const LEGAL_LINK_HAZARD = 'hazard';
export const LEGAL_LINK_DOCUMENT = 'document';
export const LEGAL_LINK_RISK_ASSESSMENT = 'risk_assessment';
export const LEGAL_LINK_RISK = 'risk';