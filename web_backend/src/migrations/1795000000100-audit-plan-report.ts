import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditPlanReport1795000000100 implements MigrationInterface {
  name = 'AuditPlanReport1795000000100';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`audit_instances\`
        ADD \`audit_method\` enum('on_site','remote') NULL,
        ADD \`worker_rep_involvement\` text NULL,
        ADD \`conclusion_conformity\` text NULL,
        ADD \`conclusion_effectiveness\` text NULL,
        ADD \`sampling_limitations\` text NULL,
        ADD \`follow_up_summary\` text NULL,
        ADD \`distribute_to_jhsc\` tinyint NOT NULL DEFAULT 0,
        ADD \`status_reason\` text NULL,
        ADD \`postponed_from\` bigint NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instances\` MODIFY \`status\` enum(
        'DRAFT','SCHEDULED','IN_PROGRESS','COMPLETED','CANCELLED','ON_HOLD',
        'POSTPONED','REPORT_ISSUED','FOLLOW_UP','CLOSED'
      ) NOT NULL DEFAULT 'SCHEDULED'
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_programs\`
        ADD \`worker_consultation_at\` bigint NULL,
        ADD \`worker_consultation_notes\` text NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_checklist_responses\`
        ADD \`sample_population\` varchar(255) NULL,
        ADD \`sample_population_size\` int NULL,
        ADD \`sample_size\` int NULL,
        ADD \`sample_method\` enum('random','systematic','judgemental','all','other') NULL,
        ADD \`sample_record_ids\` json NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_reports\`
        ADD \`issue_number\` int NULL,
        ADD \`issued_at\` bigint NULL,
        ADD \`issued_by\` varchar(255) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_reports\`
        ADD CONSTRAINT \`FK_audit_reports_issued_by\`
        FOREIGN KEY (\`issued_by\`) REFERENCES \`users\`(\`id\`)
        ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      CREATE TABLE \`audit_instance_auditee_teams\` (
        \`id\` varchar(36) NOT NULL,
        \`audit_instance_id\` varchar(36) NOT NULL,
        \`team_id\` int NOT NULL,
        \`created_at\` bigint NOT NULL,
        UNIQUE INDEX \`IDX_audit_instance_auditee_team_pair\` (\`audit_instance_id\`, \`team_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`audit_instance_auditees\` (
        \`id\` varchar(36) NOT NULL,
        \`audit_instance_id\` varchar(36) NOT NULL,
        \`user_id\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        UNIQUE INDEX \`IDX_audit_instance_auditee_pair\` (\`audit_instance_id\`, \`user_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`audit_instance_worker_reps\` (
        \`id\` varchar(36) NOT NULL,
        \`audit_instance_id\` varchar(36) NOT NULL,
        \`user_id\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        UNIQUE INDEX \`IDX_audit_instance_worker_rep_pair\` (\`audit_instance_id\`, \`user_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`audit_report_recipients\` (
        \`id\` varchar(36) NOT NULL,
        \`audit_report_id\` varchar(36) NOT NULL,
        \`user_id\` varchar(255) NULL,
        \`name\` varchar(255) NOT NULL,
        \`email\` varchar(320) NULL,
        \`is_jhsc\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instance_auditee_teams\`
        ADD CONSTRAINT \`FK_audit_instance_auditee_teams_instance\`
        FOREIGN KEY (\`audit_instance_id\`) REFERENCES \`audit_instances\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instance_auditee_teams\`
        ADD CONSTRAINT \`FK_audit_instance_auditee_teams_team\`
        FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`)
        ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instance_auditees\`
        ADD CONSTRAINT \`FK_audit_instance_auditees_instance\`
        FOREIGN KEY (\`audit_instance_id\`) REFERENCES \`audit_instances\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instance_auditees\`
        ADD CONSTRAINT \`FK_audit_instance_auditees_user\`
        FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`)
        ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instance_worker_reps\`
        ADD CONSTRAINT \`FK_audit_instance_worker_reps_instance\`
        FOREIGN KEY (\`audit_instance_id\`) REFERENCES \`audit_instances\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instance_worker_reps\`
        ADD CONSTRAINT \`FK_audit_instance_worker_reps_user\`
        FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`)
        ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_report_recipients\`
        ADD CONSTRAINT \`FK_audit_report_recipients_report\`
        FOREIGN KEY (\`audit_report_id\`) REFERENCES \`audit_reports\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_report_recipients\`
        ADD CONSTRAINT \`FK_audit_report_recipients_user\`
        FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`)
        ON DELETE SET NULL ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`audit_report_recipients\` DROP FOREIGN KEY \`FK_audit_report_recipients_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_report_recipients\` DROP FOREIGN KEY \`FK_audit_report_recipients_report\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_report_recipients\``);
    await queryRunner.query(
      `ALTER TABLE \`audit_instance_worker_reps\` DROP FOREIGN KEY \`FK_audit_instance_worker_reps_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_instance_worker_reps\` DROP FOREIGN KEY \`FK_audit_instance_worker_reps_instance\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_instance_worker_reps\``);
    await queryRunner.query(
      `ALTER TABLE \`audit_instance_auditees\` DROP FOREIGN KEY \`FK_audit_instance_auditees_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_instance_auditees\` DROP FOREIGN KEY \`FK_audit_instance_auditees_instance\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_instance_auditees\``);
    await queryRunner.query(
      `ALTER TABLE \`audit_instance_auditee_teams\` DROP FOREIGN KEY \`FK_audit_instance_auditee_teams_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_instance_auditee_teams\` DROP FOREIGN KEY \`FK_audit_instance_auditee_teams_instance\``,
    );
    await queryRunner.query(`DROP TABLE \`audit_instance_auditee_teams\``);
    await queryRunner.query(
      `ALTER TABLE \`audit_reports\` DROP FOREIGN KEY \`FK_audit_reports_issued_by\``,
    );
    await queryRunner.query(`
      ALTER TABLE \`audit_reports\`
        DROP COLUMN \`issued_by\`,
        DROP COLUMN \`issued_at\`,
        DROP COLUMN \`issue_number\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_checklist_responses\`
        DROP COLUMN \`sample_record_ids\`,
        DROP COLUMN \`sample_method\`,
        DROP COLUMN \`sample_size\`,
        DROP COLUMN \`sample_population_size\`,
        DROP COLUMN \`sample_population\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_programs\`
        DROP COLUMN \`worker_consultation_notes\`,
        DROP COLUMN \`worker_consultation_at\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instances\` MODIFY \`status\` enum(
        'DRAFT','SCHEDULED','IN_PROGRESS','COMPLETED','CANCELLED','ON_HOLD'
      ) NOT NULL DEFAULT 'SCHEDULED'
    `);
    await queryRunner.query(`
      ALTER TABLE \`audit_instances\`
        DROP COLUMN \`postponed_from\`,
        DROP COLUMN \`status_reason\`,
        DROP COLUMN \`distribute_to_jhsc\`,
        DROP COLUMN \`follow_up_summary\`,
        DROP COLUMN \`sampling_limitations\`,
        DROP COLUMN \`conclusion_effectiveness\`,
        DROP COLUMN \`conclusion_conformity\`,
        DROP COLUMN \`worker_rep_involvement\`,
        DROP COLUMN \`audit_method\`
    `);
  }
}