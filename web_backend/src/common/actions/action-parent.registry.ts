import { Injectable, Logger } from '@nestjs/common';

export type ActionParentDefinition = {
  type: string;
  permissionSubject: string;
  teamOf: (parentId: string) => Promise<number | null>;
  title: (parentId: string) => Promise<string | null>;
  link: (parentId: string, actionId: string) => string | Promise<string>;
  isHighRisk?: (parentId: string) => Promise<boolean>;
  maxDueDate?: (parentId: string) => Promise<number | null>;
  assertMutable?: (parentId: string) => Promise<void>;
};

@Injectable()
export class ActionParentRegistry {
  private readonly logger = new Logger(ActionParentRegistry.name);
  private readonly defs = new Map<string, ActionParentDefinition>();

  register(def: ActionParentDefinition): void {
    if (this.defs.has(def.type)) {
      throw new Error(`Action parent type "${def.type}" is already registered`);
    }
    this.defs.set(def.type, def);
    this.logger.log(`Registered action parent type "${def.type}"`);
  }

  get(type: string): ActionParentDefinition | undefined {
    return this.defs.get(type);
  }

  require(type: string): ActionParentDefinition {
    const def = this.defs.get(type);
    if (!def) {
      throw new Error(`Unknown action parent type "${type}"`);
    }
    return def;
  }

  listTypes(): string[] {
    return [...this.defs.keys()].sort();
  }
}