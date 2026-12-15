import { MigrationInterface, QueryRunner } from 'typeorm';

export class RiskControlsExposure1795200000001 implements MigrationInterface {
  name = 'RiskControlsExposure1795200000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`risk_controls\` (
        \`id\` varchar(36) NOT NULL,
        \`risk_id\` varchar(36) NOT NULL,
        \`description\` text NOT NULL,
        \`hierarchy_level\` enum('elimination', 'substitution', 'engineering', 'administrative', 'ppe') NOT NULL,
        \`created_by_id\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_controls\` ADD CONSTRAINT \`FK_risk_controls_risk\` FOREIGN KEY (\`risk_id\`) REFERENCES \`risks\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_controls\` ADD CONSTRAINT \`FK_risk_controls_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`risk_exposed_job_roles\` (
        \`id\` varchar(36) NOT NULL,
        \`risk_id\` varchar(36) NOT NULL,
        \`job_role_id\` varchar(36) NOT NULL,
        \`created_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_risk_exposed_job_roles\` (\`risk_id\`, \`job_role_id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_exposed_job_roles\` ADD CONSTRAINT \`FK_rejr_risk\` FOREIGN KEY (\`risk_id\`) REFERENCES \`risks\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_exposed_job_roles\` ADD CONSTRAINT \`FK_rejr_job_role\` FOREIGN KEY (\`job_role_id\`) REFERENCES \`job_roles\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`risk_assessment_participants\` (
        \`id\` varchar(36) NOT NULL,
        \`risk_assessment_id\` varchar(36) NOT NULL,
        \`user_id\` varchar(255) NOT NULL,
        \`non_managerial\` tinyint NOT NULL DEFAULT 1,
        \`created_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_risk_assessment_participants\` (\`risk_assessment_id\`, \`user_id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_participants\` ADD CONSTRAINT \`FK_rap_assessment\` FOREIGN KEY (\`risk_assessment_id\`) REFERENCES \`risk_assessments\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_participants\` ADD CONSTRAINT \`FK_rap_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_initial_rpn\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` CHANGE \`initial_rpn_id\` \`current_rpn_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_current_rpn\` FOREIGN KEY (\`current_rpn_id\`) REFERENCES \`rpns\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD \`inherent_rpn_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_inherent_rpn\` FOREIGN KEY (\`inherent_rpn_id\`) REFERENCES \`rpns\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD \`exposed_groups\` json NOT NULL DEFAULT (JSON_ARRAY())`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD \`exposed_count\` int NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD \`activity_type\` enum('routine', 'non_routine', 'emergency') NOT NULL DEFAULT 'routine'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD \`site_area_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD \`hazard_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_site_area\` FOREIGN KEY (\`site_area_id\`) REFERENCES \`site_areas\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_hazard\` FOREIGN KEY (\`hazard_id\`) REFERENCES \`hazards\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `UPDATE \`risks\` SET \`exposed_groups\` = JSON_ARRAY(), \`activity_type\` = 'routine'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_hazard\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_site_area\``,
    );
    await queryRunner.query(`ALTER TABLE \`risks\` DROP COLUMN \`hazard_id\``);
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP COLUMN \`site_area_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP COLUMN \`activity_type\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP COLUMN \`exposed_count\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP COLUMN \`exposed_groups\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_inherent_rpn\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP COLUMN \`inherent_rpn_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_current_rpn\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` CHANGE \`current_rpn_id\` \`initial_rpn_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_initial_rpn\` FOREIGN KEY (\`initial_rpn_id\`) REFERENCES \`rpns\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_participants\` DROP FOREIGN KEY \`FK_rap_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_participants\` DROP FOREIGN KEY \`FK_rap_assessment\``,
    );
    await queryRunner.query(`DROP TABLE \`risk_assessment_participants\``);

    await queryRunner.query(
      `ALTER TABLE \`risk_exposed_job_roles\` DROP FOREIGN KEY \`FK_rejr_job_role\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_exposed_job_roles\` DROP FOREIGN KEY \`FK_rejr_risk\``,
    );
    await queryRunner.query(`DROP TABLE \`risk_exposed_job_roles\``);

    await queryRunner.query(
      `ALTER TABLE \`risk_controls\` DROP FOREIGN KEY \`FK_risk_controls_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_controls\` DROP FOREIGN KEY \`FK_risk_controls_risk\``,
    );
    await queryRunner.query(`DROP TABLE \`risk_controls\``);
  }
}