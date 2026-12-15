import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  BUILTIN_CONFORMITY_LEVELS,
  BUILTIN_MATURITY_LEVELS,
  BUILTIN_SCALE_CONFORMITY_ID,
  BUILTIN_SCALE_MATURITY_ID,
} from '../gap/gap-builtin';

export class GapAssessments1795100000000 implements MigrationInterface {
  name = 'GapAssessments1795100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`gap_scales\` (
        \`id\` varchar(36) NOT NULL,
        \`key\` varchar(64) NULL,
        \`name\` varchar(255) NOT NULL,
        \`built_in\` tinyint NOT NULL DEFAULT 0,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_gap_scales_key\` (\`key\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`gap_scale_levels\` (
        \`id\` varchar(36) NOT NULL,
        \`scale_id\` varchar(36) NOT NULL,
        \`value\` int NOT NULL,
        \`key\` varchar(64) NULL,
        \`label\` varchar(255) NOT NULL,
        \`score_percent\` decimal(5,2) NULL,
        \`is_gap\` tinyint NOT NULL DEFAULT 0,
        \`is_not_applicable\` tinyint NOT NULL DEFAULT 0,
        \`color\` char(7) NOT NULL,
        \`sort_order\` int NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_gap_scale_levels_scale\` (\`scale_id\`),
        CONSTRAINT \`FK_gap_scale_levels_scale\` FOREIGN KEY (\`scale_id\`) REFERENCES \`gap_scales\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`gap_templates\` (
        \`id\` varchar(36) NOT NULL,
        \`standard_version_id\` varchar(36) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`description\` text NULL,
        \`scale_id\` varchar(36) NOT NULL,
        \`two_part\` tinyint NOT NULL DEFAULT 1,
        \`implemented_window_months\` int NOT NULL DEFAULT 12,
        \`status\` enum('draft','published','retired') NOT NULL DEFAULT 'draft',
        \`built_in\` tinyint NOT NULL DEFAULT 0,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_gap_templates_version\` (\`standard_version_id\`),
        CONSTRAINT \`FK_gap_templates_version\` FOREIGN KEY (\`standard_version_id\`) REFERENCES \`standard_versions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_templates_scale\` FOREIGN KEY (\`scale_id\`) REFERENCES \`gap_scales\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`gap_questions\` (
        \`id\` varchar(36) NOT NULL,
        \`template_id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`clause_documented_information_id\` varchar(36) NULL,
        \`text\` text NOT NULL,
        \`guidance\` text NULL,
        \`sort_order\` int NOT NULL DEFAULT 0,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_gap_questions_template\` (\`template_id\`),
        INDEX \`IDX_gap_questions_clause\` (\`clause_id\`),
        CONSTRAINT \`FK_gap_questions_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`gap_templates\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_questions_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_questions_di\` FOREIGN KEY (\`clause_documented_information_id\`) REFERENCES \`clause_documented_information\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`gap_assessments\` (
        \`id\` varchar(36) NOT NULL,
        \`template_id\` varchar(36) NOT NULL,
        \`standard_version_id\` varchar(36) NOT NULL,
        \`title\` varchar(255) NOT NULL,
        \`team_id\` int NOT NULL,
        \`site_id\` varchar(36) NULL,
        \`lead_assessor_id\` varchar(255) NOT NULL,
        \`status\` enum('draft','in_progress','completed') NOT NULL DEFAULT 'draft',
        \`started_at\` bigint NULL,
        \`completed_at\` bigint NULL,
        \`completed_by\` varchar(255) NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_gap_assessments_team\` (\`team_id\`),
        CONSTRAINT \`FK_gap_assessments_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`gap_templates\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_assessments_version\` FOREIGN KEY (\`standard_version_id\`) REFERENCES \`standard_versions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_assessments_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_assessments_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_assessments_lead\` FOREIGN KEY (\`lead_assessor_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_assessments_completed_by\` FOREIGN KEY (\`completed_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_assessments_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`gap_items\` (
        \`id\` varchar(36) NOT NULL,
        \`assessment_id\` varchar(36) NOT NULL,
        \`question_id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`documented_level_id\` varchar(36) NULL,
        \`implemented_level_id\` varchar(36) NULL,
        \`not_applicable_justification\` text NULL,
        \`gap_description\` text NULL,
        \`recommended_action\` text NULL,
        \`owner_id\` varchar(255) NULL,
        \`priority\` enum('high','medium','low') NULL,
        \`target_date\` bigint NULL,
        \`score_percent\` decimal(5,2) NULL,
        \`is_gap\` tinyint NOT NULL DEFAULT 0,
        \`assessed_by_id\` varchar(255) NULL,
        \`assessed_at\` bigint NULL,
        \`updated_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_gap_items_assessment\` (\`assessment_id\`),
        INDEX \`IDX_gap_items_clause\` (\`clause_id\`),
        CONSTRAINT \`FK_gap_items_assessment\` FOREIGN KEY (\`assessment_id\`) REFERENCES \`gap_assessments\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_items_question\` FOREIGN KEY (\`question_id\`) REFERENCES \`gap_questions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_items_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_items_doc_level\` FOREIGN KEY (\`documented_level_id\`) REFERENCES \`gap_scale_levels\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_items_impl_level\` FOREIGN KEY (\`implemented_level_id\`) REFERENCES \`gap_scale_levels\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_items_owner\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_items_assessed_by\` FOREIGN KEY (\`assessed_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`gap_item_evidence\` (
        \`id\` varchar(36) NOT NULL,
        \`gap_item_id\` varchar(36) NOT NULL,
        \`record_type\` varchar(64) NULL,
        \`record_id\` varchar(36) NULL,
        \`record_version_id\` varchar(36) NULL,
        \`file_id\` varchar(36) NULL,
        \`note\` text NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_gap_item_evidence_item\` (\`gap_item_id\`),
        CONSTRAINT \`FK_gap_item_evidence_item\` FOREIGN KEY (\`gap_item_id\`) REFERENCES \`gap_items\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_item_evidence_file\` FOREIGN KEY (\`file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_item_evidence_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`gap_item_interviewees\` (
        \`id\` varchar(36) NOT NULL,
        \`gap_item_id\` varchar(36) NOT NULL,
        \`job_role_id\` varchar(36) NULL,
        \`role_text\` varchar(255) NULL,
        \`count\` int NOT NULL DEFAULT 1,
        \`note\` text NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_gap_item_interviewees_item\` (\`gap_item_id\`),
        CONSTRAINT \`FK_gap_item_interviewees_item\` FOREIGN KEY (\`gap_item_id\`) REFERENCES \`gap_items\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_gap_item_interviewees_role\` FOREIGN KEY (\`job_role_id\`) REFERENCES \`job_roles\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    const users = (await queryRunner.query(
      `SELECT id FROM users ORDER BY created_at ASC LIMIT 1`,
    )) as { id: string }[];
    const seedUser = users[0]?.id ?? 'seed';
    const now = Date.now();

    await queryRunner.query(
      `INSERT INTO gap_scales (id, \`key\`, name, built_in, created_by, created_at, updated_at, deleted)
       VALUES (?, 'conformity', 'Conformity', 1, ?, ?, ?, 0)`,
      [BUILTIN_SCALE_CONFORMITY_ID, seedUser, now, now],
    );
    await queryRunner.query(
      `INSERT INTO gap_scales (id, \`key\`, name, built_in, created_by, created_at, updated_at, deleted)
       VALUES (?, 'maturity', 'Maturity', 1, ?, ?, ?, 0)`,
      [BUILTIN_SCALE_MATURITY_ID, seedUser, now, now],
    );

    for (const level of BUILTIN_CONFORMITY_LEVELS) {
      await queryRunner.query(
        `INSERT INTO gap_scale_levels
          (id, scale_id, value, \`key\`, label, score_percent, is_gap, is_not_applicable, color, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          level.id,
          BUILTIN_SCALE_CONFORMITY_ID,
          level.value,
          level.key,
          level.label,
          level.scorePercent,
          level.isGap ? 1 : 0,
          level.isNotApplicable ? 1 : 0,
          level.color,
          level.sortOrder,
        ],
      );
    }
    for (const level of BUILTIN_MATURITY_LEVELS) {
      await queryRunner.query(
        `INSERT INTO gap_scale_levels
          (id, scale_id, value, \`key\`, label, score_percent, is_gap, is_not_applicable, color, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          level.id,
          BUILTIN_SCALE_MATURITY_ID,
          level.value,
          level.key,
          level.label,
          level.scorePercent,
          level.isGap ? 1 : 0,
          level.isNotApplicable ? 1 : 0,
          level.color,
          level.sortOrder,
        ],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`gap_item_interviewees\` DROP FOREIGN KEY \`FK_gap_item_interviewees_role\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`gap_item_interviewees\` DROP FOREIGN KEY \`FK_gap_item_interviewees_item\``,
    );
    await queryRunner.query(`DROP TABLE \`gap_item_interviewees\``);

    await queryRunner.query(
      `ALTER TABLE \`gap_item_evidence\` DROP FOREIGN KEY \`FK_gap_item_evidence_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`gap_item_evidence\` DROP FOREIGN KEY \`FK_gap_item_evidence_file\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`gap_item_evidence\` DROP FOREIGN KEY \`FK_gap_item_evidence_item\``,
    );
    await queryRunner.query(`DROP TABLE \`gap_item_evidence\``);

    const itemFks = [
      'FK_gap_items_assessed_by',
      'FK_gap_items_owner',
      'FK_gap_items_impl_level',
      'FK_gap_items_doc_level',
      'FK_gap_items_clause',
      'FK_gap_items_question',
      'FK_gap_items_assessment',
    ];
    for (const fk of itemFks) {
      await queryRunner.query(
        `ALTER TABLE \`gap_items\` DROP FOREIGN KEY \`${fk}\``,
      );
    }
    await queryRunner.query(`DROP TABLE \`gap_items\``);

    const assessmentFks = [
      'FK_gap_assessments_created_by',
      'FK_gap_assessments_completed_by',
      'FK_gap_assessments_lead',
      'FK_gap_assessments_site',
      'FK_gap_assessments_team',
      'FK_gap_assessments_version',
      'FK_gap_assessments_template',
    ];
    for (const fk of assessmentFks) {
      await queryRunner.query(
        `ALTER TABLE \`gap_assessments\` DROP FOREIGN KEY \`${fk}\``,
      );
    }
    await queryRunner.query(`DROP TABLE \`gap_assessments\``);

    await queryRunner.query(
      `ALTER TABLE \`gap_questions\` DROP FOREIGN KEY \`FK_gap_questions_di\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`gap_questions\` DROP FOREIGN KEY \`FK_gap_questions_clause\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`gap_questions\` DROP FOREIGN KEY \`FK_gap_questions_template\``,
    );
    await queryRunner.query(`DROP TABLE \`gap_questions\``);

    await queryRunner.query(
      `ALTER TABLE \`gap_templates\` DROP FOREIGN KEY \`FK_gap_templates_scale\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`gap_templates\` DROP FOREIGN KEY \`FK_gap_templates_version\``,
    );
    await queryRunner.query(`DROP TABLE \`gap_templates\``);

    await queryRunner.query(
      `ALTER TABLE \`gap_scale_levels\` DROP FOREIGN KEY \`FK_gap_scale_levels_scale\``,
    );
    await queryRunner.query(`DROP TABLE \`gap_scale_levels\``);
    await queryRunner.query(`DROP TABLE \`gap_scales\``);
  }
}