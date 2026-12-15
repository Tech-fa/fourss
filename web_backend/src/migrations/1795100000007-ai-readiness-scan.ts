import { MigrationInterface, QueryRunner } from 'typeorm';

export class AiReadinessScan1795100000007 implements MigrationInterface {
  name = 'AiReadinessScan1795100000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`ai_readiness_scans\` (
        \`id\` varchar(36) NOT NULL,
        \`gap_assessment_id\` varchar(36) NOT NULL,
        \`team_id\` int NOT NULL,
        \`standard_version_id\` varchar(36) NOT NULL,
        \`title\` varchar(255) NOT NULL,
        \`status\` enum('collecting','ready_for_review','reviewed','cancelled') NOT NULL DEFAULT 'collecting',
        \`source_document_ids\` json NOT NULL,
        \`model\` varchar(128) NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        INDEX \`IDX_ai_readiness_scans_gap\` (\`gap_assessment_id\`),
        INDEX \`IDX_ai_readiness_scans_team\` (\`team_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`ai_gap_findings\` (
        \`id\` varchar(36) NOT NULL,
        \`scan_id\` varchar(36) NOT NULL,
        \`gap_item_id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`aspect\` enum('documented','implemented') NOT NULL,
        \`proposed_result\` varchar(64) NOT NULL,
        \`finding_text\` text NOT NULL,
        \`searched_source_ids\` json NULL,
        \`status\` enum('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
        \`decided_by\` varchar(255) NULL,
        \`decided_at\` bigint NULL,
        \`ai_call_log_id\` varchar(36) NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        INDEX \`IDX_ai_gap_findings_scan\` (\`scan_id\`),
        INDEX \`IDX_ai_gap_findings_item_aspect\` (\`gap_item_id\`, \`aspect\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`ai_gap_findings\``);
    await queryRunner.query(`DROP TABLE \`ai_readiness_scans\``);
  }
}