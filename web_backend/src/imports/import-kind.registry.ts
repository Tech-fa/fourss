import { Injectable, OnModuleInit } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import type { PermissionEnum } from '../permissions/permissions';

export type ImportRowError = {
  column: string;
  code: string;
  params?: Record<string, string>;
};

export type ImportRowResult = {
  row: number;
  data: Record<string, string>;
  errors: ImportRowError[];
};

export type ImportCommitSummary = {
  created: number;
  updated: number;
  unchanged: number;
};

export type ImportCommitOutcome = ImportCommitSummary & {
  pending?: unknown;
};

export type ImportColumnDef = {
  name: string;
  required: boolean;
  description: string;
};

export type ImportKindPermission = {
  subject: string;
  actions: string[];
};

export type ImportValidateContext = {
  actorId: string;
  teamIds: number[];
};

export type ImportKindDef = {
  kind: string;
  labelKey: string;
  permission: ImportKindPermission;
  columns: ImportColumnDef[];
  example: Record<string, string>;
  validate(
    rows: ImportRowResult[],
    ctx: ImportValidateContext,
  ): Promise<ImportRowResult[]>;
  commit(
    rows: ImportRowResult[],
    manager: EntityManager,
    user: { id: string },
  ): Promise<ImportCommitOutcome>;
  afterCommit?(
    summary: ImportCommitSummary,
    user: { id: string },
    pending?: unknown,
  ): Promise<void>;
};

@Injectable()
export class ImportKindRegistry implements OnModuleInit {
  private readonly kinds = new Map<string, ImportKindDef>();

  onModuleInit() {
    // Kinds register via ImportsModule factory providers.
  }

  register(def: ImportKindDef) {
    if (this.kinds.has(def.kind)) {
      throw new Error(`Import kind already registered: ${def.kind}`);
    }
    this.kinds.set(def.kind, def);
  }

  get(kind: string): ImportKindDef | undefined {
    return this.kinds.get(kind);
  }

  list(): ImportKindDef[] {
    return [...this.kinds.values()];
  }
}