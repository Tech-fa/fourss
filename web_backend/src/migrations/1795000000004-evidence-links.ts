import { MigrationInterface, QueryRunner } from 'typeorm';

export class EvidenceLinks1795000000004 implements MigrationInterface {
  name = 'EvidenceLinks1795000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`evidence_mapping_rules\` (
        \`id\` varchar(36) NOT NULL,
        \`record_type\` varchar(64) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`enabled\` tinyint NOT NULL DEFAULT 1,
        \`created_by\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_evidence_rules_record_clause\` (\`record_type\`, \`clause_id\`),
        CONSTRAINT \`FK_evidence_rules_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_evidence_rules_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`clause_evidence_links\` (
        \`id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`record_type\` varchar(64) NOT NULL,
        \`record_id\` varchar(64) NOT NULL,
        \`record_version_id\` varchar(64) NULL,
        \`source\` enum('manual','rule','ai') NOT NULL,
        \`rule_id\` varchar(36) NULL,
        \`note\` text NULL,
        \`created_by\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_clause_evidence_record\` (\`record_type\`, \`record_id\`),
        INDEX \`IDX_clause_evidence_clause\` (\`clause_id\`),
        CONSTRAINT \`FK_clause_evidence_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_clause_evidence_rule\` FOREIGN KEY (\`rule_id\`) REFERENCES \`evidence_mapping_rules\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_clause_evidence_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`clause_evidence_links\``);
    await queryRunner.query(`DROP TABLE \`evidence_mapping_rules\``);
  }
}