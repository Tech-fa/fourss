import { MigrationInterface, QueryRunner } from 'typeorm';

export class ClauseCrosswalks1795000000201 implements MigrationInterface {
  name = 'ClauseCrosswalks1795000000201';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`clause_crosswalks\` (
        \`id\` varchar(36) NOT NULL,
        \`source_clause_id\` varchar(36) NOT NULL,
        \`target_clause_id\` varchar(36) NOT NULL,
        \`relation\` enum('equivalent','partial','related') NOT NULL,
        \`note\` text NULL,
        \`origin\` enum('seed','manual','import') NOT NULL,
        \`created_by\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_crosswalk_source\` (\`source_clause_id\`),
        INDEX \`IDX_crosswalk_target\` (\`target_clause_id\`),
        CONSTRAINT \`FK_crosswalk_source\` FOREIGN KEY (\`source_clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_crosswalk_target\` FOREIGN KEY (\`target_clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_crosswalk_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`standard_transitions\` (
        \`id\` varchar(36) NOT NULL,
        \`from_version_id\` varchar(36) NOT NULL,
        \`to_version_id\` varchar(36) NOT NULL,
        \`status\` enum('open','completed') NOT NULL DEFAULT 'open',
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_transition_versions\` (\`from_version_id\`, \`to_version_id\`),
        CONSTRAINT \`FK_transition_from\` FOREIGN KEY (\`from_version_id\`) REFERENCES \`standard_versions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_transition_to\` FOREIGN KEY (\`to_version_id\`) REFERENCES \`standard_versions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_transition_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`standard_transition_items\` (
        \`id\` varchar(36) NOT NULL,
        \`transition_id\` varchar(36) NOT NULL,
        \`old_clause_id\` varchar(36) NOT NULL,
        \`suggested_clause_id\` varchar(36) NULL,
        \`new_clause_id\` varchar(36) NULL,
        \`classification\` varchar(32) NOT NULL,
        \`reference_counts\` json NOT NULL,
        \`decision\` enum('pending','remapped','dismissed') NOT NULL DEFAULT 'pending',
        \`note\` text NULL,
        \`decided_by\` varchar(255) NULL,
        \`decided_at\` bigint NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_transition_item_transition\` (\`transition_id\`),
        CONSTRAINT \`FK_transition_item_transition\` FOREIGN KEY (\`transition_id\`) REFERENCES \`standard_transitions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_transition_item_old\` FOREIGN KEY (\`old_clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_transition_item_suggested\` FOREIGN KEY (\`suggested_clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_transition_item_new\` FOREIGN KEY (\`new_clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_transition_item_decided_by\` FOREIGN KEY (\`decided_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`cor_equivalency_documents\` (
        \`id\` varchar(36) NOT NULL,
        \`kind\` enum('iso_certificate','cb_audit_report') NOT NULL,
        \`document_id\` varchar(36) NOT NULL,
        \`covers_ontario\` tinyint NOT NULL DEFAULT 0,
        \`issued_on\` bigint NULL,
        \`expires_on\` bigint NULL,
        \`note\` text NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_cor_equivalency_kind\` (\`kind\`, \`deleted\`),
        CONSTRAINT \`FK_cor_equivalency_document\` FOREIGN KEY (\`document_id\`) REFERENCES \`documents\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_cor_equivalency_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`cor_equivalency_documents\``);
    await queryRunner.query(`DROP TABLE \`standard_transition_items\``);
    await queryRunner.query(`DROP TABLE \`standard_transitions\``);
    await queryRunner.query(`DROP TABLE \`clause_crosswalks\``);
  }
}