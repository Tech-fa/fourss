import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AuditInstanceStatus } from '../audit/entities/audit-instance.entity';
import { ClauseEvidenceLink } from '../evidence/entities/clause-evidence-link.entity';
import { Clause } from '../standards/entities/clause.entity';
import { ClauseApplicability } from '../standards/entities/clause-applicability.entity';
import { ClauseOwner } from './entities/clause-owner.entity';

export type VersionClauseRow = {
  id: string;
  parentId: string | null;
  number: string;
  title: string;
  kind: string;
  sortOrder: number;
  depth: number;
  applicable: boolean;
};

export type LinkAggregateRow = {
  clauseId: string;
  recordType: string;
  recordId: string;
  linkId: string;
  recordVersionId: string | null;
};

export type ClauseAuditResultRow = {
  clauseId: string;
  auditInstanceId: string;
  auditEndDate: number;
  gradeCode: string;
  gradeSortOrder: number;
};

const QUALIFYING_STATUSES = [
  AuditInstanceStatus.COMPLETED,
  AuditInstanceStatus.REPORT_ISSUED,
  AuditInstanceStatus.FOLLOW_UP,
  AuditInstanceStatus.CLOSED,
];

@Injectable()
export class BinderQuery {
  constructor(
    @InjectRepository(Clause)
    private readonly clauseRepository: Repository<Clause>,
    @InjectRepository(ClauseApplicability)
    private readonly applicabilityRepository: Repository<ClauseApplicability>,
    @InjectRepository(ClauseEvidenceLink)
    private readonly linkRepository: Repository<ClauseEvidenceLink>,
    @InjectRepository(ClauseOwner)
    private readonly ownerRepository: Repository<ClauseOwner>,
  ) {}

  async loadVersionClauses(versionId: string): Promise<VersionClauseRow[]> {
    const clauses = await this.clauseRepository.find({
      where: { standardVersionId: versionId, deleted: false },
      order: { sortOrder: 'ASC' },
    });
    const applic = await this.applicabilityRepository.find({
      where: { clauseId: In(clauses.map((c) => c.id)) },
    });
    const applicByClause = new Map(applic.map((a) => [a.clauseId, a.applicable]));
    return clauses.map((c) => ({
      id: c.id,
      parentId: c.parentId,
      number: c.number,
      title: c.title,
      kind: c.kind,
      sortOrder: c.sortOrder,
      depth: c.depth,
      applicable: applicByClause.has(c.id) ? applicByClause.get(c.id)! : true,
    }));
  }

  async loadOwners(
    clauseIds: string[],
  ): Promise<Map<string, { userId: string; name: string }>> {
    if (clauseIds.length === 0) {
      return new Map();
    }
    const rows = await this.ownerRepository.find({
      where: { clauseId: In(clauseIds) },
      relations: ['user'],
    });
    const map = new Map<string, { userId: string; name: string }>();
    for (const row of rows) {
      const name = row.user
        ? `${row.user.fname ?? ''} ${row.user.lname ?? ''}`.trim() ||
          row.userId
        : row.userId;
      map.set(row.clauseId, { userId: row.userId, name });
    }
    return map;
  }

  async loadLinkAggregatesForVersion(
    versionId: string,
  ): Promise<LinkAggregateRow[]> {
    return this.linkRepository
      .createQueryBuilder('l')
      .innerJoin('l.clause', 'c')
      .select([
        'l.clauseId AS clauseId',
        'l.recordType AS recordType',
        'l.recordId AS recordId',
        'l.id AS linkId',
        'l.recordVersionId AS recordVersionId',
      ])
      .where('c.standard_version_id = :versionId', { versionId })
      .andWhere('l.deleted = :deleted', { deleted: false })
      .getRawMany<LinkAggregateRow>();
  }

  async loadLinksForClause(clauseId: string): Promise<ClauseEvidenceLink[]> {
    return this.linkRepository.find({
      where: { clauseId, deleted: false },
      order: { createdAt: 'DESC' },
    });
  }

  async loadCrosswalkCandidateLinks(
    mappedClauseIds: string[],
    excludeDismissedForClause: string,
  ): Promise<ClauseEvidenceLink[]> {
    if (mappedClauseIds.length === 0) {
      return [];
    }
    return this.linkRepository
      .createQueryBuilder('l')
      .leftJoin(
        'evidence_candidate_dismissals',
        'd',
        'd.clause_evidence_link_id = l.id AND d.clause_id = :forClause',
        { forClause: excludeDismissedForClause },
      )
      .where('l.clause_id IN (:...mappedClauseIds)', { mappedClauseIds })
      .andWhere('l.deleted = :deleted', { deleted: false })
      .andWhere('d.id IS NULL')
      .getMany();
  }

  async loadLatestAuditResultsByClause(
    clauseIds: string[],
  ): Promise<Map<string, ClauseAuditResultRow>> {
    const result = new Map<string, ClauseAuditResultRow>();
    if (clauseIds.length === 0) {
      return result;
    }
    const statusList = QUALIFYING_STATUSES.map((s) => `'${s}'`).join(',');
    const placeholders = clauseIds.map(() => '?').join(',');
    const params = [...clauseIds, ...clauseIds];
    const rows: {
      clauseId: string;
      auditInstanceId: string;
      auditEndDate: string;
      gradeCode: string;
      gradeSortOrder: string;
    }[] = await this.linkRepository.manager.query(
      `
      SELECT
        t.clause_id AS clauseId,
        t.audit_instance_id AS auditInstanceId,
        t.end_date AS auditEndDate,
        g.code AS gradeCode,
        g.sort_order AS gradeSortOrder
      FROM (
        SELECT
          bc.clause_id,
          ai.id AS audit_instance_id,
          ai.end_date,
          f.id AS finding_id,
          f.grade_id,
          ROW_NUMBER() OVER (
            PARTITION BY bc.clause_id
            ORDER BY ai.end_date DESC, ai.id DESC
          ) AS inst_rank
        FROM (
          SELECT DISTINCT cqc.clause_id, acr.id AS response_id, acr.audit_instance_id
          FROM checklist_question_clauses cqc
          INNER JOIN audit_checklist_responses acr ON acr.question_definition_id = cqc.question_definition_id
          WHERE cqc.clause_id IN (${placeholders})
          UNION
          SELECT DISTINCT af.clause_id, af.audit_checklist_response_id AS response_id, af.audit_instance_id
          FROM audit_findings af
          WHERE af.clause_id IN (${placeholders}) AND af.clause_id IS NOT NULL
        ) bc
        INNER JOIN audit_instances ai ON ai.id = bc.audit_instance_id
        LEFT JOIN audit_findings f ON f.audit_instance_id = ai.id
          AND (
            f.clause_id = bc.clause_id
            OR f.audit_checklist_response_id = bc.response_id
          )
        WHERE ai.status IN (${statusList})
          AND ai.end_date IS NOT NULL
      ) t
      INNER JOIN audit_finding_grades g ON g.id = t.grade_id
      WHERE t.inst_rank = 1 AND t.grade_id IS NOT NULL
      `,
      params,
    );
    const byClause = new Map<string, ClauseAuditResultRow[]>();
    for (const row of rows) {
      const pick: ClauseAuditResultRow = {
        clauseId: row.clauseId,
        auditInstanceId: row.auditInstanceId,
        auditEndDate: Number(row.auditEndDate),
        gradeCode: row.gradeCode,
        gradeSortOrder: Number(row.gradeSortOrder),
      };
      const list = byClause.get(pick.clauseId) ?? [];
      list.push(pick);
      byClause.set(pick.clauseId, list);
    }
    for (const [clauseId, grades] of byClause) {
      const worst = grades.reduce((a, b) =>
        a.gradeSortOrder <= b.gradeSortOrder ? a : b,
      );
      result.set(clauseId, worst);
    }
    const clausesWithInstanceOnly: {
      clauseId: string;
      auditInstanceId: string;
      auditEndDate: string;
    }[] = await this.linkRepository.manager.query(
      `
      SELECT clause_id AS clauseId, audit_instance_id AS auditInstanceId, end_date AS auditEndDate
      FROM (
        SELECT
          bc.clause_id,
          ai.id AS audit_instance_id,
          ai.end_date,
          ROW_NUMBER() OVER (
            PARTITION BY bc.clause_id
            ORDER BY ai.end_date DESC, ai.id DESC
          ) AS inst_rank
        FROM (
          SELECT DISTINCT cqc.clause_id, acr.audit_instance_id
          FROM checklist_question_clauses cqc
          INNER JOIN audit_checklist_responses acr ON acr.question_definition_id = cqc.question_definition_id
          WHERE cqc.clause_id IN (${placeholders})
          UNION
          SELECT DISTINCT af.clause_id, af.audit_instance_id
          FROM audit_findings af
          WHERE af.clause_id IN (${placeholders}) AND af.clause_id IS NOT NULL
        ) bc
        INNER JOIN audit_instances ai ON ai.id = bc.audit_instance_id
        WHERE ai.status IN (${statusList})
          AND ai.end_date IS NOT NULL
      ) x
      WHERE inst_rank = 1
      `,
      [...clauseIds, ...clauseIds],
    );
    for (const row of clausesWithInstanceOnly) {
      if (!result.has(row.clauseId)) {
        result.set(row.clauseId, {
          clauseId: row.clauseId,
          auditInstanceId: row.auditInstanceId,
          auditEndDate: Number(row.auditEndDate),
          gradeCode: 'conforming',
          gradeSortOrder: Number.MAX_SAFE_INTEGER,
        });
      }
    }
    return result;
  }
}