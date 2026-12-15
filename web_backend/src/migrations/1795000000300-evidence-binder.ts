import { MigrationInterface, QueryRunner } from 'typeorm';

export class EvidenceBinder1795000000300 implements MigrationInterface {
  name = 'EvidenceBinder1795000000300';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`clause_owners\` (
        \`id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`user_id\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_clause_owners_clause\` (\`clause_id\`),
        CONSTRAINT \`FK_clause_owners_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_clause_owners_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`evidence_binder_settings\` (
        \`id\` int NOT NULL,
        \`stale_months\` int NOT NULL DEFAULT 12,
        \`updated_by\` varchar(255) NULL,
        \`updated_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_evidence_binder_settings_user\` FOREIGN KEY (\`updated_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(
      `INSERT INTO \`evidence_binder_settings\` (\`id\`, \`stale_months\`, \`updated_by\`, \`updated_at\`) VALUES (1, 12, NULL, UNIX_TIMESTAMP() * 1000)`,
    );
    await queryRunner.query(`
      CREATE TABLE \`evidence_candidate_dismissals\` (
        \`id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`clause_evidence_link_id\` varchar(36) NOT NULL,
        \`dismissed_by\` varchar(255) NOT NULL,
        \`dismissed_at\` bigint NOT NULL,
        \`note\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_evidence_candidate_dismissal\` (\`clause_id\`, \`clause_evidence_link_id\`),
        CONSTRAINT \`FK_evidence_candidate_dismissal_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_evidence_candidate_dismissal_link\` FOREIGN KEY (\`clause_evidence_link_id\`) REFERENCES \`clause_evidence_links\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_evidence_candidate_dismissal_user\` FOREIGN KEY (\`dismissed_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
    const hasComposite = await queryRunner.query(
      `SHOW INDEX FROM \`clause_evidence_links\` WHERE Key_name = 'IDX_clause_evidence_clause_record_type'`,
    );
    if (!Array.isArray(hasComposite) || hasComposite.length === 0) {
      await queryRunner.query(
        `CREATE INDEX \`IDX_clause_evidence_clause_record_type\` ON \`clause_evidence_links\` (\`clause_id\`, \`record_type\`)`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_clause_evidence_clause_record_type\` ON \`clause_evidence_links\``,
    );
    await queryRunner.query(`DROP TABLE \`evidence_candidate_dismissals\``);
    await queryRunner.query(`DROP TABLE \`evidence_binder_settings\``);
    await queryRunner.query(`DROP TABLE \`clause_owners\``);
  }
}