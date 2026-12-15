import { MigrationInterface, QueryRunner } from "typeorm";
import { v4 as uuid } from "uuid";
import { parseClauseReferences } from "../audit/checklist-reference";
import { defaultAuditFindingGrades } from "../audit/audit.config";

export class AuditClauseLinksGrades1795000000002 implements MigrationInterface {
  name = "AuditClauseLinksGrades1795000000002";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`checklist_question_clauses\` (
        \`id\` varchar(36) NOT NULL,
        \`question_definition_id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`created_at\` bigint NOT NULL,
        UNIQUE INDEX \`UQ_question_clause\` (\`question_definition_id\`, \`clause_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      ALTER TABLE \`checklist_question_clauses\`
      ADD CONSTRAINT \`FK_checklist_question_clauses_question\`
      FOREIGN KEY (\`question_definition_id\`) REFERENCES \`checklist_question_definitions\`(\`id\`)
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`checklist_question_clauses\`
      ADD CONSTRAINT \`FK_checklist_question_clauses_clause\`
      FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`)
      ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      CREATE TABLE \`audit_finding_grades\` (
        \`id\` varchar(36) NOT NULL,
        \`code\` varchar(64) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`category\` enum('NON_CONFORMITY','OBSERVATION','OPPORTUNITY_FOR_IMPROVEMENT','POSITIVE_PRACTICE') NOT NULL,
        \`colour\` varchar(7) NOT NULL,
        \`sort_order\` int NOT NULL,
        \`is_default\` tinyint NOT NULL DEFAULT 0,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        UNIQUE INDEX \`UQ_audit_finding_grades_code\` (\`code\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    const now = Date.now();
    for (const [index, grade] of defaultAuditFindingGrades.entries()) {
      const id = uuid();
      await queryRunner.query(
        `INSERT INTO audit_finding_grades (id, code, name, category, colour, sort_order, is_default, created_at, updated_at, deleted)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, 0)`,
        [
          id,
          grade.code,
          grade.name,
          grade.category,
          grade.colour,
          grade.sortOrder,
          now + index,
          now + index,
        ],
      );
    }

    await queryRunner.query(`
      ALTER TABLE \`audit_findings\`
      ADD \`grade_id\` varchar(36) NULL,
      ADD \`clause_id\` varchar(36) NULL,
      ADD \`legal_reference\` varchar(500) NULL,
      ADD \`objective_evidence\` text NULL
    `);

    await queryRunner.query(`
      UPDATE audit_findings f
      INNER JOIN audit_finding_grades g ON g.code = CASE f.classification
        WHEN 'NON_CONFORMITY' THEN 'minor_nc'
        WHEN 'OBSERVATION' THEN 'observation'
        WHEN 'OPPORTUNITY_FOR_IMPROVEMENT' THEN 'ofi'
        ELSE 'minor_nc'
      END
      SET f.grade_id = g.id
      WHERE f.grade_id IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE \`audit_findings\`
      MODIFY \`classification\` enum('NON_CONFORMITY','OBSERVATION','OPPORTUNITY_FOR_IMPROVEMENT','POSITIVE_PRACTICE') NOT NULL DEFAULT 'NON_CONFORMITY'
    `);

    await queryRunner.query(`
      ALTER TABLE \`audit_findings\`
      MODIFY \`grade_id\` varchar(36) NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE \`audit_findings\`
      ADD CONSTRAINT \`FK_audit_findings_grade\`
      FOREIGN KEY (\`grade_id\`) REFERENCES \`audit_finding_grades\`(\`id\`)
      ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_findings\`
      ADD CONSTRAINT \`FK_audit_findings_clause\`
      FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`)
      ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    await this.convertReferences(queryRunner);
  }

  private async convertReferences(queryRunner: QueryRunner): Promise<void> {
    const standardRows: { id: string }[] = await queryRunner.query(
      `SELECT id FROM standards WHERE deleted = 0 AND (short_name = 'ISO 45001' OR name = 'ISO 45001') LIMIT 1`,
    );
    if (!standardRows.length) return;

    const versionRows: { id: string }[] = await queryRunner.query(
      `SELECT id FROM standard_versions WHERE standard_id = ? AND status = 'current' AND deleted = 0 ORDER BY year DESC LIMIT 1`,
      [standardRows[0].id],
    );
    if (!versionRows.length) return;
    const versionId = versionRows[0].id;

    const clauseRows: { id: string; number: string }[] = await queryRunner.query(
      `SELECT id, number FROM clauses WHERE standard_version_id = ? AND deleted = 0`,
      [versionId],
    );
    if (!clauseRows.length) return;
    const byNumber = new Map(clauseRows.map((c) => [c.number, c.id]));

    const questions: { id: string; reference: string }[] = await queryRunner.query(
      `SELECT id, reference FROM checklist_question_definitions WHERE reference IS NOT NULL AND TRIM(reference) <> ''`,
    );

    const existing: { question_definition_id: string; clause_id: string }[] =
      await queryRunner.query(
        `SELECT question_definition_id, clause_id FROM checklist_question_clauses`,
      );
    const linkKey = (q: string, c: string) => `${q}:${c}`;
    const seen = new Set(
      existing.map((row) => linkKey(row.question_definition_id, row.clause_id)),
    );

    const now = Date.now();
    for (const question of questions) {
      for (const token of parseClauseReferences(question.reference)) {
        const clauseId = byNumber.get(token);
        if (!clauseId) continue;
        const key = linkKey(question.id, clauseId);
        if (seen.has(key)) continue;
        seen.add(key);
        await queryRunner.query(
          `INSERT INTO checklist_question_clauses (id, question_definition_id, clause_id, created_at) VALUES (?, ?, ?, ?)`,
          [uuid(), question.id, clauseId, now],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`audit_findings\` DROP FOREIGN KEY \`FK_audit_findings_clause\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_findings\` DROP FOREIGN KEY \`FK_audit_findings_grade\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_findings\`
      DROP COLUMN \`objective_evidence\`,
      DROP COLUMN \`legal_reference\`,
      DROP COLUMN \`clause_id\`,
      DROP COLUMN \`grade_id\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_findings\`
      MODIFY \`classification\` enum('NON_CONFORMITY','OBSERVATION','OPPORTUNITY_FOR_IMPROVEMENT') NOT NULL DEFAULT 'NON_CONFORMITY'
    `);
    await queryRunner.query(`DROP TABLE \`audit_finding_grades\``);
    await queryRunner.query(`
      ALTER TABLE \`checklist_question_clauses\` DROP FOREIGN KEY \`FK_checklist_question_clauses_clause\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`checklist_question_clauses\` DROP FOREIGN KEY \`FK_checklist_question_clauses_question\`
    `);
    await queryRunner.query(`DROP TABLE \`checklist_question_clauses\``);
  }
}