import { TZDate } from '@date-fns/tz';
import { AuditInstanceStatus } from './entities/audit-instance.entity';
import { DEFAULT_TIME_ZONE } from '../util/deadline';

export type CoverageCellStatus = 'audited' | 'planned' | 'not_covered';

export type CoverageRowKind = 'clause' | 'site' | 'process';

export const AUDITED_INSTANCE_STATUSES: ReadonlySet<AuditInstanceStatus> = new Set(
  [
    AuditInstanceStatus.COMPLETED,
    AuditInstanceStatus.REPORT_ISSUED,
    AuditInstanceStatus.FOLLOW_UP,
    AuditInstanceStatus.CLOSED,
  ],
);

export function programCycleYears(
  startDateMs: number,
  durationYears: number,
  tz: string = DEFAULT_TIME_ZONE,
): number[] {
  const startYear = new TZDate(startDateMs, tz).getFullYear();
  const duration = Math.max(1, durationYears);
  return Array.from({ length: duration }, (_, i) => startYear + i);
}

export function instanceCalendarYear(
  endDateMs: number | null | undefined,
  startDateMs: number | null | undefined,
  tz: string = DEFAULT_TIME_ZONE,
): number | null {
  const ms = endDateMs ?? startDateMs;
  if (ms == null) {
    return null;
  }
  return new TZDate(ms, tz).getFullYear();
}

export function normalizeProcessName(process: string): string {
  return process.trim();
}

export function processRowKey(process: string): string {
  return normalizeProcessName(process).toLowerCase();
}

export interface CoverageClauseInput {
  id: string;
  number: string;
  title: string;
  parentId: string | null;
  isLeafClause: boolean;
  applicable: boolean;
}

export interface CoverageInstanceInput {
  id: string;
  status: AuditInstanceStatus;
  year: number | null;
  siteId: string | null;
  processKey: string | null;
  auditedClauseIds: string[];
  plannedClauseIdsFromChecklist: string[];
  postponedWithoutDate: boolean;
}

export interface CoverageScheduleEntryInput {
  id: string;
  year: number;
  siteId: string | null;
  process: string;
  deleted: boolean;
  plannedClauseIds: string[];
}

export interface CoverageSiteInput {
  id: string;
  name: string;
}

export interface CoverageMatrixRow {
  key: string;
  kind: CoverageRowKind;
  label: string;
  parentKey?: string | null;
  cells: Record<number, CoverageCellStatus>;
}

export interface CoverageSummary {
  applicableLeafClauses: number;
  applicableLeafClausesAuditedInCycle: number;
  applicableLeafClauseAuditedPercent: number;
  activeSites: number;
  sitesAuditedAtLeastOnceInCycle: number;
  siteAuditedPercent: number;
}

export interface CoverageMatrixResult {
  years: number[];
  clauseRows: CoverageMatrixRow[];
  siteRows: CoverageMatrixRow[];
  processRows: CoverageMatrixRow[];
  summary: CoverageSummary;
}

function mergeStatus(
  current: CoverageCellStatus,
  next: CoverageCellStatus,
): CoverageCellStatus {
  if (current === 'audited' || next === 'audited') {
    return 'audited';
  }
  if (current === 'planned' || next === 'planned') {
    return 'planned';
  }
  return 'not_covered';
}

function isExcludedFromAudited(status: AuditInstanceStatus): boolean {
  return (
    status === AuditInstanceStatus.CANCELLED ||
    status === AuditInstanceStatus.POSTPONED
  );
}

function instanceCountsAsAudited(instance: CoverageInstanceInput): boolean {
  if (isExcludedFromAudited(instance.status)) {
    return false;
  }
  return AUDITED_INSTANCE_STATUSES.has(instance.status);
}

function instanceCountsForPlanned(instance: CoverageInstanceInput): boolean {
  if (instance.status === AuditInstanceStatus.CANCELLED) {
    return false;
  }
  if (instance.postponedWithoutDate) {
    return false;
  }
  if (AUDITED_INSTANCE_STATUSES.has(instance.status)) {
    return false;
  }
  return true;
}

function leafClauseStatusInYear(
  clauseId: string,
  year: number,
  instances: CoverageInstanceInput[],
  entries: CoverageScheduleEntryInput[],
): CoverageCellStatus {
  let status: CoverageCellStatus = 'not_covered';

  for (const instance of instances) {
    if (instance.year !== year) {
      continue;
    }
    if (instanceCountsAsAudited(instance) && instance.auditedClauseIds.includes(clauseId)) {
      status = 'audited';
    }
  }
  if (status === 'audited') {
    return status;
  }

  for (const entry of entries) {
    if (entry.deleted || entry.year !== year) {
      continue;
    }
    if (entry.plannedClauseIds.includes(clauseId)) {
      status = mergeStatus(status, 'planned');
    }
  }

  for (const instance of instances) {
    if (instance.year !== year || !instanceCountsForPlanned(instance)) {
      continue;
    }
    if (instance.plannedClauseIdsFromChecklist.includes(clauseId)) {
      status = mergeStatus(status, 'planned');
    }
  }

  return status;
}

function rollupParentStatus(childStatuses: CoverageCellStatus[]): CoverageCellStatus {
  if (childStatuses.length === 0) {
    return 'not_covered';
  }
  if (childStatuses.every((s) => s === 'audited')) {
    return 'audited';
  }
  if (childStatuses.every((s) => s === 'audited' || s === 'planned')) {
    return 'planned';
  }
  return 'not_covered';
}

function siteStatusInYear(
  siteId: string,
  year: number,
  instances: CoverageInstanceInput[],
  entries: CoverageScheduleEntryInput[],
): CoverageCellStatus {
  let status: CoverageCellStatus = 'not_covered';

  for (const instance of instances) {
    if (instance.year !== year || instance.siteId !== siteId) {
      continue;
    }
    if (instanceCountsAsAudited(instance)) {
      status = 'audited';
    } else if (instanceCountsForPlanned(instance)) {
      status = mergeStatus(status, 'planned');
    }
  }

  for (const entry of entries) {
    if (entry.deleted || entry.year !== year || entry.siteId !== siteId) {
      continue;
    }
    status = mergeStatus(status, 'planned');
  }

  return status;
}

function processStatusInYear(
  processKey: string,
  year: number,
  instances: CoverageInstanceInput[],
  entries: CoverageScheduleEntryInput[],
): CoverageCellStatus {
  let status: CoverageCellStatus = 'not_covered';

  for (const instance of instances) {
    if (instance.year !== year || instance.processKey !== processKey) {
      continue;
    }
    if (instanceCountsAsAudited(instance)) {
      status = 'audited';
    } else if (instanceCountsForPlanned(instance)) {
      status = mergeStatus(status, 'planned');
    }
  }

  for (const entry of entries) {
    if (entry.deleted || entry.year !== year) {
      continue;
    }
    if (processRowKey(entry.process) !== processKey) {
      continue;
    }
    status = mergeStatus(status, 'planned');
  }

  return status;
}

export function buildCoverageMatrix(input: {
  years: number[];
  clauses: CoverageClauseInput[];
  sites: CoverageSiteInput[];
  instances: CoverageInstanceInput[];
  scheduleEntries: CoverageScheduleEntryInput[];
}): CoverageMatrixResult {
  const applicableLeaves = input.clauses.filter((c) => c.isLeafClause && c.applicable);
  const clauseById = new Map(input.clauses.map((c) => [c.id, c]));

  const childrenByParent = new Map<string, string[]>();
  for (const clause of input.clauses) {
    if (!clause.parentId) {
      continue;
    }
    const list = childrenByParent.get(clause.parentId) ?? [];
    list.push(clause.id);
    childrenByParent.set(clause.parentId, list);
  }

  const leafClauseCells = new Map<string, Record<number, CoverageCellStatus>>();
  for (const leaf of applicableLeaves) {
    const cells: Record<number, CoverageCellStatus> = {};
    for (const year of input.years) {
      cells[year] = leafClauseStatusInYear(
        leaf.id,
        year,
        input.instances,
        input.scheduleEntries,
      );
    }
    leafClauseCells.set(leaf.id, cells);
  }

  const clauseRows: CoverageMatrixRow[] = [];
  for (const clause of input.clauses.filter((c) => c.applicable)) {
    const cells: Record<number, CoverageCellStatus> = {};
    if (clause.isLeafClause) {
      const leafCells = leafClauseCells.get(clause.id) ?? {};
      for (const year of input.years) {
        cells[year] = leafCells[year] ?? 'not_covered';
      }
    } else {
      const childIds = (childrenByParent.get(clause.id) ?? []).filter((id) => {
        const child = clauseById.get(id);
        return child?.applicable;
      });
      const descendantLeaves = childIds.flatMap((id) =>
        collectApplicableLeafDescendants(id, clauseById, childrenByParent),
      );
      for (const year of input.years) {
        const childStatuses = descendantLeaves.map(
          (leafId) => leafClauseCells.get(leafId)?.[year] ?? 'not_covered',
        );
        cells[year] = rollupParentStatus(childStatuses);
      }
    }
    clauseRows.push({
      key: clause.id,
      kind: 'clause',
      label: `${clause.number} ${clause.title}`.trim(),
      parentKey: clause.parentId,
      cells,
    });
  }

  const siteRows: CoverageMatrixRow[] = input.sites.map((site) => {
    const cells: Record<number, CoverageCellStatus> = {};
    for (const year of input.years) {
      cells[year] = siteStatusInYear(
        site.id,
        year,
        input.instances,
        input.scheduleEntries,
      );
    }
    return {
      key: site.id,
      kind: 'site',
      label: site.name,
      cells,
    };
  });

  const processLabels = new Map<string, string>();
  for (const entry of input.scheduleEntries) {
    if (entry.deleted) {
      continue;
    }
    const key = processRowKey(entry.process);
    if (!key) {
      continue;
    }
    if (!processLabels.has(key)) {
      processLabels.set(key, normalizeProcessName(entry.process));
    }
  }
  const processRows: CoverageMatrixRow[] = [...processLabels.entries()]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([key, label]) => {
      const cells: Record<number, CoverageCellStatus> = {};
      for (const year of input.years) {
        cells[year] = processStatusInYear(
          key,
          year,
          input.instances,
          input.scheduleEntries,
        );
      }
      return { key, kind: 'process', label, cells };
    });

  const auditedLeavesInCycle = applicableLeaves.filter((leaf) =>
    input.years.some((year) => leafClauseCells.get(leaf.id)?.[year] === 'audited'),
  ).length;

  const sitesAuditedInCycle = input.sites.filter((site) =>
    input.years.some((year) => {
      const row = siteRows.find((r) => r.key === site.id);
      return row?.cells[year] === 'audited';
    }),
  ).length;

  const leafPercent =
    applicableLeaves.length === 0
      ? 0
      : Math.round((auditedLeavesInCycle / applicableLeaves.length) * 10000) /
        100;

  const sitePercent =
    input.sites.length === 0
      ? 0
      : Math.round((sitesAuditedInCycle / input.sites.length) * 10000) / 100;

  return {
    years: input.years,
    clauseRows,
    siteRows,
    processRows,
    summary: {
      applicableLeafClauses: applicableLeaves.length,
      applicableLeafClausesAuditedInCycle: auditedLeavesInCycle,
      applicableLeafClauseAuditedPercent: leafPercent,
      activeSites: input.sites.length,
      sitesAuditedAtLeastOnceInCycle: sitesAuditedInCycle,
      siteAuditedPercent: sitePercent,
    },
  };
}

function collectApplicableLeafDescendants(
  clauseId: string,
  clauseById: Map<string, CoverageClauseInput>,
  childrenByParent: Map<string, string[]>,
): string[] {
  const clause = clauseById.get(clauseId);
  if (!clause || !clause.applicable) {
    return [];
  }
  if (clause.isLeafClause) {
    return [clauseId];
  }
  const children = childrenByParent.get(clauseId) ?? [];
  return children.flatMap((childId) =>
    collectApplicableLeafDescendants(childId, clauseById, childrenByParent),
  );
}