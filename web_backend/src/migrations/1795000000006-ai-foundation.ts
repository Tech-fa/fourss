import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

export class AiFoundation1795000000006 implements MigrationInterface {
  name = 'AiFoundation1795000000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const now = Date.now();
    const settingsId = uuidv4();
    await queryRunner.query(`
      CREATE TABLE \`ai_settings\` (
        \`id\` varchar(36) NOT NULL,
        \`enabled\` tinyint NOT NULL DEFAULT 1,
        \`disabled_features\` json NOT NULL DEFAULT ('[]'),
        \`updated_by\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(
      `INSERT INTO \`ai_settings\` (\`id\`, \`enabled\`, \`disabled_features\`, \`created_at\`, \`updated_at\`, \`deleted\`)
       VALUES (?, 1, '[]', ?, ?, 0)`,
      [settingsId, now, now],
    );

    await queryRunner.query(`
      CREATE TABLE \`ai_call_logs\` (
        \`id\` varchar(36) NOT NULL,
        \`feature\` varchar(64) NOT NULL,
        \`user_id\` varchar(255) NULL,
        \`model\` varchar(128) NOT NULL,
        \`client\` varchar(128) NULL,
        \`http_method\` varchar(8) NOT NULL,
        \`route\` varchar(255) NOT NULL,
        \`record_type\` varchar(64) NULL,
        \`record_id\` varchar(64) NULL,
        \`outcome\` enum('success','refused','error') NOT NULL,
        \`status_code\` int NOT NULL,
        \`duration_ms\` int NOT NULL,
        \`called_at\` bigint NOT NULL,
        \`created_at\` bigint NOT NULL,
        INDEX \`IDX_ai_call_logs_called_at\` (\`called_at\`),
        INDEX \`IDX_ai_call_logs_feature_called\` (\`feature\`, \`called_at\`),
        INDEX \`IDX_ai_call_logs_user_called\` (\`user_id\`, \`called_at\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`ai_citations\` (
        \`id\` varchar(36) NOT NULL,
        \`owner_type\` varchar(64) NOT NULL,
        \`owner_id\` varchar(36) NOT NULL,
        \`source_type\` enum('document','record') NOT NULL,
        \`document_id\` varchar(255) NULL,
        \`document_version_id\` int NULL,
        \`record_type\` varchar(64) NULL,
        \`record_id\` varchar(64) NULL,
        \`file_id\` varchar(255) NULL,
        \`page\` int NULL,
        \`passage\` text NULL,
        \`verified\` tinyint NOT NULL DEFAULT 0,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`ai_clause_suggestions\` (
        \`id\` varchar(36) NOT NULL,
        \`record_type\` varchar(64) NOT NULL,
        \`record_id\` varchar(64) NOT NULL,
        \`record_version_id\` varchar(64) NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`rationale\` text NOT NULL,
        \`status\` enum('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
        \`reject_reason\` text NULL,
        \`decided_by\` varchar(255) NULL,
        \`decided_at\` bigint NULL,
        \`evidence_link_id\` varchar(36) NULL,
        \`model\` varchar(128) NOT NULL,
        \`ai_call_log_id\` varchar(36) NOT NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(
      `ALTER TABLE \`document_ai_sources\` ADD \`page_offsets\` json NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`document_ai_sources\` DROP COLUMN \`page_offsets\``,
    );
    await queryRunner.query(`DROP TABLE \`ai_clause_suggestions\``);
    await queryRunner.query(`DROP TABLE \`ai_citations\``);
    await queryRunner.query(`DROP TABLE \`ai_call_logs\``);
    await queryRunner.query(`DROP TABLE \`ai_settings\``);
  }
}