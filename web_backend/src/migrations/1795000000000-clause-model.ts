import { MigrationInterface, QueryRunner } from "typeorm";

export class ClauseModel1795000000000 implements MigrationInterface {
  name = "ClauseModel1795000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`standards\` ADD \`key\` varchar(64) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standards\` ADD UNIQUE INDEX \`UQ_standards_key\` (\`key\`)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standards\` ADD \`short_name\` varchar(64) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standards\` ADD \`family\` varchar(128) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standards\` ADD \`built_in\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standards\` ADD \`created_at\` bigint NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standards\` ADD \`updated_at\` bigint NULL`,
    );

    await queryRunner.query(
      `CREATE TABLE \`standard_versions\` (\`id\` varchar(36) NOT NULL, \`standard_id\` varchar(36) NOT NULL, \`key\` varchar(64) NOT NULL, \`label\` varchar(255) NOT NULL, \`year\` int NOT NULL, \`amendment\` varchar(64) NULL, \`status\` enum ('draft', 'current', 'superseded') NOT NULL DEFAULT 'current', \`source_note\` text NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_standard_versions_key\` (\`key\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standard_versions\` ADD CONSTRAINT \`FK_standard_versions_standard\` FOREIGN KEY (\`standard_id\`) REFERENCES \`standards\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`clauses\` (\`id\` varchar(36) NOT NULL, \`standard_version_id\` varchar(36) NOT NULL, \`parent_id\` varchar(36) NULL, \`number\` varchar(32) NOT NULL, \`title\` varchar(500) NOT NULL, \`kind\` enum ('clause', 'element', 'question') NOT NULL, \`sort_order\` int NOT NULL, \`depth\` int NOT NULL, \`guidance\` text NULL, \`licensed_text\` mediumtext NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_clause_version_number\` (\`standard_version_id\`, \`number\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`clauses\` ADD CONSTRAINT \`FK_clauses_version\` FOREIGN KEY (\`standard_version_id\`) REFERENCES \`standard_versions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`clauses\` ADD CONSTRAINT \`FK_clauses_parent\` FOREIGN KEY (\`parent_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`clause_scoring\` (\`clause_id\` varchar(36) NOT NULL, \`points_possible\` int NOT NULL, \`scoring_type\` enum ('all_or_nothing', 'partial') NULL, \`verification_techniques\` json NULL, \`split_cells\` tinyint NOT NULL DEFAULT 0, \`legislated\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`clause_id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`clause_scoring\` ADD CONSTRAINT \`FK_clause_scoring_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`clause_documented_information\` (\`id\` varchar(36) NOT NULL, \`clause_id\` varchar(36) NOT NULL, \`key\` varchar(128) NOT NULL, \`title\` varchar(255) NOT NULL, \`kind\` enum ('document', 'record') NOT NULL, \`description\` text NOT NULL, \`sort_order\` int NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_clause_documented_key\` (\`clause_id\`, \`key\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`clause_documented_information\` ADD CONSTRAINT \`FK_clause_documented_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`clause_applicability\` (\`id\` varchar(36) NOT NULL, \`clause_id\` varchar(36) NOT NULL, \`applicable\` tinyint NOT NULL, \`justification\` text NOT NULL, \`decided_by\` varchar(255) NOT NULL, \`decided_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, UNIQUE INDEX \`UQ_clause_applicability_clause\` (\`clause_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`clause_applicability\` ADD CONSTRAINT \`FK_clause_applicability_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`clause_applicability\` ADD CONSTRAINT \`FK_clause_applicability_user\` FOREIGN KEY (\`decided_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`standard_implementations\` ADD \`standard_version_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standard_implementations\` ADD CONSTRAINT \`FK_standard_implementations_version\` FOREIGN KEY (\`standard_version_id\`) REFERENCES \`standard_versions\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`standard_implementation_documents\` ADD \`documented_information_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`standard_implementation_documents\` ADD CONSTRAINT \`FK_impl_documents_documented_info\` FOREIGN KEY (\`documented_information_id\`) REFERENCES \`clause_documented_information\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`standard_implementation_documents\` DROP FOREIGN KEY \`FK_impl_documents_documented_info\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`standard_implementation_documents\` DROP COLUMN \`documented_information_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`standard_implementations\` DROP FOREIGN KEY \`FK_standard_implementations_version\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`standard_implementations\` DROP COLUMN \`standard_version_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`clause_applicability\` DROP FOREIGN KEY \`FK_clause_applicability_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`clause_applicability\` DROP FOREIGN KEY \`FK_clause_applicability_clause\``,
    );
    await queryRunner.query(`DROP TABLE \`clause_applicability\``);
    await queryRunner.query(
      `ALTER TABLE \`clause_documented_information\` DROP FOREIGN KEY \`FK_clause_documented_clause\``,
    );
    await queryRunner.query(`DROP TABLE \`clause_documented_information\``);
    await queryRunner.query(
      `ALTER TABLE \`clause_scoring\` DROP FOREIGN KEY \`FK_clause_scoring_clause\``,
    );
    await queryRunner.query(`DROP TABLE \`clause_scoring\``);
    await queryRunner.query(
      `ALTER TABLE \`clauses\` DROP FOREIGN KEY \`FK_clauses_parent\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`clauses\` DROP FOREIGN KEY \`FK_clauses_version\``,
    );
    await queryRunner.query(`DROP TABLE \`clauses\``);
    await queryRunner.query(
      `ALTER TABLE \`standard_versions\` DROP FOREIGN KEY \`FK_standard_versions_standard\``,
    );
    await queryRunner.query(`DROP TABLE \`standard_versions\``);
    await queryRunner.query(
      `ALTER TABLE \`standards\` DROP INDEX \`UQ_standards_key\``,
    );
    await queryRunner.query(`ALTER TABLE \`standards\` DROP COLUMN \`updated_at\``);
    await queryRunner.query(`ALTER TABLE \`standards\` DROP COLUMN \`created_at\``);
    await queryRunner.query(`ALTER TABLE \`standards\` DROP COLUMN \`built_in\``);
    await queryRunner.query(`ALTER TABLE \`standards\` DROP COLUMN \`family\``);
    await queryRunner.query(`ALTER TABLE \`standards\` DROP COLUMN \`short_name\``);
    await queryRunner.query(`ALTER TABLE \`standards\` DROP COLUMN \`key\``);
  }
}