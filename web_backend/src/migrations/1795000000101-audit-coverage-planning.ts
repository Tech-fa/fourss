import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditCoveragePlanning1795000000101 implements MigrationInterface {
  name = 'AuditCoveragePlanning1795000000101';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`audit_instances\`
        ADD \`site_id\` varchar(36) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instances\`
        ADD CONSTRAINT \`FK_audit_instances_site\`
        FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`)
        ON DELETE SET NULL ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_program_schedule_entries\`
        ADD \`site_id\` varchar(36) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_program_schedule_entries\`
        ADD CONSTRAINT \`FK_audit_schedule_entries_site\`
        FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`)
        ON DELETE SET NULL ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      CREATE TABLE \`audit_schedule_entry_clauses\` (
        \`id\` varchar(36) NOT NULL,
        \`schedule_entry_id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`created_at\` bigint NOT NULL,
        UNIQUE INDEX \`UQ_audit_schedule_entry_clause\` (\`schedule_entry_id\`, \`clause_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_schedule_entry_clauses\`
        ADD CONSTRAINT \`FK_asec_schedule_entry\`
        FOREIGN KEY (\`schedule_entry_id\`) REFERENCES \`audit_program_schedule_entries\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_schedule_entry_clauses\`
        ADD CONSTRAINT \`FK_asec_clause\`
        FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`)
        ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      CREATE TABLE \`audit_frequency_decisions\` (
        \`id\` varchar(36) NOT NULL,
        \`audit_program_id\` varchar(36) NOT NULL,
        \`subject_type\` enum('site','process') NOT NULL,
        \`site_id\` varchar(36) NULL,
        \`process_name\` varchar(255) NULL,
        \`score\` int NOT NULL,
        \`suggested_interval_months\` int NOT NULL,
        \`signals\` json NOT NULL,
        \`decision\` enum('accepted','overridden') NOT NULL,
        \`interval_months\` int NOT NULL,
        \`reason\` text NULL,
        \`decided_by\` varchar(255) NOT NULL,
        \`decided_at\` bigint NOT NULL,
        \`created_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_frequency_decisions\`
        ADD CONSTRAINT \`FK_afd_audit_program\`
        FOREIGN KEY (\`audit_program_id\`) REFERENCES \`audit_programs\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_frequency_decisions\`
        ADD CONSTRAINT \`FK_afd_site\`
        FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`)
        ON DELETE SET NULL ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`audit_frequency_decisions\` DROP FOREIGN KEY \`FK_afd_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_frequency_decisions\` DROP FOREIGN KEY \`FK_afd_audit_program\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_frequency_decisions\``);
    await queryRunner.query(
      `ALTER TABLE \`audit_schedule_entry_clauses\` DROP FOREIGN KEY \`FK_asec_clause\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_schedule_entry_clauses\` DROP FOREIGN KEY \`FK_asec_schedule_entry\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_schedule_entry_clauses\``);
    await queryRunner.query(
      `ALTER TABLE \`audit_program_schedule_entries\` DROP FOREIGN KEY \`FK_audit_schedule_entries_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_program_schedule_entries\` DROP COLUMN \`site_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_instances\` DROP FOREIGN KEY \`FK_audit_instances_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_instances\` DROP COLUMN \`site_id\``,
    );
  }
}