import { MigrationInterface, QueryRunner } from 'typeorm';

export class RiskManagement1794498890066 implements MigrationInterface {
  name = 'RiskManagement1794498890066';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`risk_factors\` (\`id\` varchar(36) NOT NULL, \`title\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_risk_factors_title\` (\`title\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_factor_scales\` (\`id\` varchar(36) NOT NULL, \`factor_id\` varchar(36) NOT NULL, \`scale\` int NOT NULL, \`scale_name\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_ranges\` (\`id\` varchar(36) NOT NULL, \`title\` varchar(255) NOT NULL, \`colour\` varchar(32) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_risk_ranges_title\` (\`title\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_settings\` (\`id\` varchar(36) NOT NULL, \`title\` varchar(255) NOT NULL, \`review\` enum ('monthly', 'quarterly', 'yearly') NOT NULL DEFAULT 'monthly', \`operation_threshold\` decimal(12,2) NOT NULL DEFAULT 0, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_risk_settings_title\` (\`title\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_setting_factor_scales\` (\`id\` varchar(36) NOT NULL, \`risk_setting_id\` varchar(36) NOT NULL, \`risk_factor_id\` varchar(36) NOT NULL, \`weight\` decimal(12,4) NOT NULL DEFAULT 1, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_setting_teams\` (\`id\` varchar(36) NOT NULL, \`risk_setting_id\` varchar(36) NOT NULL, \`team_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_range_scales\` (\`id\` varchar(36) NOT NULL, \`setting_id\` varchar(36) NOT NULL, \`range_id\` varchar(36) NOT NULL, \`min\` decimal(12,2) NOT NULL, \`max\` decimal(12,2) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_activities\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`created_by_id\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_risk_activities_name\` (\`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_activity_teams\` (\`id\` varchar(36) NOT NULL, \`activity_id\` varchar(36) NOT NULL, \`team_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_types\` (\`id\` varchar(36) NOT NULL, \`title\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_risk_types_title\` (\`title\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`rpns\` (\`id\` varchar(36) NOT NULL, \`score\` decimal(12,2) NOT NULL, \`scale_ids\` json NOT NULL, \`created_by_id\` varchar(255) NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_assessments\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`activity_id\` varchar(36) NOT NULL, \`risk_setting_id\` varchar(36) NOT NULL, \`team_id\` int NOT NULL, \`assessment_date\` bigint NOT NULL, \`next_review_date\` bigint NOT NULL, \`risk_type_id\` varchar(36) NULL, \`created_by_id\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risks\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`causes\` json NOT NULL, \`effects\` json NOT NULL, \`status\` enum ('open', 'monitored') NOT NULL DEFAULT 'open', \`risk_assessment_id\` varchar(36) NOT NULL, \`initial_rpn_id\` varchar(36) NULL, \`residual_rpn_id\` varchar(36) NULL, \`created_by_id\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`hazard_types\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_hazard_types_name\` (\`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`hazards\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`description\` text NULL, \`hazard_type_id\` varchar(36) NOT NULL, \`team_id\` int NOT NULL, \`created_by_id\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`hazard_risk_assessment_links\` (\`id\` varchar(36) NOT NULL, \`hazard_id\` varchar(36) NOT NULL, \`risk_assessment_id\` varchar(36) NOT NULL, \`created_at\` bigint NOT NULL, PRIMARY KEY (\`id\`), UNIQUE INDEX \`UQ_hazard_assessment_link\` (\`hazard_id\`, \`risk_assessment_id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`risk_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_factor_scales\` ADD CONSTRAINT \`FK_risk_factor_scales_factor\` FOREIGN KEY (\`factor_id\`) REFERENCES \`risk_factors\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_factor_scales\` ADD CONSTRAINT \`FK_rsfs_setting\` FOREIGN KEY (\`risk_setting_id\`) REFERENCES \`risk_settings\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_factor_scales\` ADD CONSTRAINT \`FK_rsfs_factor\` FOREIGN KEY (\`risk_factor_id\`) REFERENCES \`risk_factors\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_teams\` ADD CONSTRAINT \`FK_rst_setting\` FOREIGN KEY (\`risk_setting_id\`) REFERENCES \`risk_settings\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_teams\` ADD CONSTRAINT \`FK_rst_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_range_scales\` ADD CONSTRAINT \`FK_rrs_setting\` FOREIGN KEY (\`setting_id\`) REFERENCES \`risk_settings\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_range_scales\` ADD CONSTRAINT \`FK_rrs_range\` FOREIGN KEY (\`range_id\`) REFERENCES \`risk_ranges\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_activities\` ADD CONSTRAINT \`FK_risk_activities_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_activity_teams\` ADD CONSTRAINT \`FK_rat_activity\` FOREIGN KEY (\`activity_id\`) REFERENCES \`risk_activities\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_activity_teams\` ADD CONSTRAINT \`FK_rat_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`rpns\` ADD CONSTRAINT \`FK_rpns_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_activity\` FOREIGN KEY (\`activity_id\`) REFERENCES \`risk_activities\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_setting\` FOREIGN KEY (\`risk_setting_id\`) REFERENCES \`risk_settings\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_type\` FOREIGN KEY (\`risk_type_id\`) REFERENCES \`risk_types\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_assessment\` FOREIGN KEY (\`risk_assessment_id\`) REFERENCES \`risk_assessments\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_initial_rpn\` FOREIGN KEY (\`initial_rpn_id\`) REFERENCES \`rpns\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_residual_rpn\` FOREIGN KEY (\`residual_rpn_id\`) REFERENCES \`rpns\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` ADD CONSTRAINT \`FK_risks_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazards\` ADD CONSTRAINT \`FK_hazards_type\` FOREIGN KEY (\`hazard_type_id\`) REFERENCES \`hazard_types\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazards\` ADD CONSTRAINT \`FK_hazards_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazards\` ADD CONSTRAINT \`FK_hazards_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_risk_assessment_links\` ADD CONSTRAINT \`FK_hral_hazard\` FOREIGN KEY (\`hazard_id\`) REFERENCES \`hazards\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_risk_assessment_links\` ADD CONSTRAINT \`FK_hral_assessment\` FOREIGN KEY (\`risk_assessment_id\`) REFERENCES \`risk_assessments\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD CONSTRAINT \`FK_immediate_actions_risk\` FOREIGN KEY (\`risk_id\`) REFERENCES \`risks\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP FOREIGN KEY \`FK_immediate_actions_risk\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_risk_assessment_links\` DROP FOREIGN KEY \`FK_hral_assessment\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_risk_assessment_links\` DROP FOREIGN KEY \`FK_hral_hazard\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazards\` DROP FOREIGN KEY \`FK_hazards_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazards\` DROP FOREIGN KEY \`FK_hazards_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazards\` DROP FOREIGN KEY \`FK_hazards_type\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_residual_rpn\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_initial_rpn\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risks\` DROP FOREIGN KEY \`FK_risks_assessment\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_type\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_setting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_activity\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`rpns\` DROP FOREIGN KEY \`FK_rpns_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_activity_teams\` DROP FOREIGN KEY \`FK_rat_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_activity_teams\` DROP FOREIGN KEY \`FK_rat_activity\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_activities\` DROP FOREIGN KEY \`FK_risk_activities_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_range_scales\` DROP FOREIGN KEY \`FK_rrs_range\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_range_scales\` DROP FOREIGN KEY \`FK_rrs_setting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_teams\` DROP FOREIGN KEY \`FK_rst_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_teams\` DROP FOREIGN KEY \`FK_rst_setting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_factor_scales\` DROP FOREIGN KEY \`FK_rsfs_factor\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_setting_factor_scales\` DROP FOREIGN KEY \`FK_rsfs_setting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_factor_scales\` DROP FOREIGN KEY \`FK_risk_factor_scales_factor\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`risk_id\``,
    );
    await queryRunner.query(`DROP TABLE \`hazard_risk_assessment_links\``);
    await queryRunner.query(`DROP TABLE \`hazards\``);
    await queryRunner.query(`DROP TABLE \`hazard_types\``);
    await queryRunner.query(`DROP TABLE \`risks\``);
    await queryRunner.query(`DROP TABLE \`risk_assessments\``);
    await queryRunner.query(`DROP TABLE \`rpns\``);
    await queryRunner.query(`DROP TABLE \`risk_types\``);
    await queryRunner.query(`DROP TABLE \`risk_activity_teams\``);
    await queryRunner.query(`DROP TABLE \`risk_activities\``);
    await queryRunner.query(`DROP TABLE \`risk_range_scales\``);
    await queryRunner.query(`DROP TABLE \`risk_setting_teams\``);
    await queryRunner.query(`DROP TABLE \`risk_setting_factor_scales\``);
    await queryRunner.query(`DROP TABLE \`risk_settings\``);
    await queryRunner.query(`DROP TABLE \`risk_ranges\``);
    await queryRunner.query(`DROP TABLE \`risk_factor_scales\``);
    await queryRunner.query(`DROP TABLE \`risk_factors\``);
  }
}