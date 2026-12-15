import { MigrationInterface, QueryRunner } from 'typeorm';

export class PsychosocialSurveys1795000001000 implements MigrationInterface {
  name = 'PsychosocialSurveys1795000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`sites\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`primary_site_id\` int NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD CONSTRAINT \`FK_users_primary_site\` FOREIGN KEY (\`primary_site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    const raCols: { Field: string }[] = await queryRunner.query(
      `SHOW COLUMNS FROM \`risk_assessments\` LIKE 'site_id'`,
    );
    if (!raCols.length) {
      await queryRunner.query(
        `ALTER TABLE \`risk_assessments\` ADD \`site_id\` int NULL`,
      );
      await queryRunner.query(
        `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
      );
    }

    await queryRunner.query(
      `CREATE TABLE \`psy_survey_templates\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`description\` text NULL, \`created_by_id\` varchar(36) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_dimensions\` (\`id\` varchar(36) NOT NULL, \`template_id\` varchar(36) NOT NULL, \`code\` varchar(64) NOT NULL, \`name\` varchar(255) NOT NULL, \`hazard_type_id\` varchar(36) NOT NULL, \`adverse_threshold\` decimal(5,1) NOT NULL, \`sort_order\` int NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_questions\` (\`id\` varchar(36) NOT NULL, \`dimension_id\` varchar(36) NOT NULL, \`code\` varchar(64) NOT NULL, \`text\` text NOT NULL, \`reverse\` tinyint NOT NULL DEFAULT 0, \`sort_order\` int NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_surveys\` (\`id\` varchar(36) NOT NULL, \`template_id\` varchar(36) NOT NULL, \`title\` varchar(255) NOT NULL, \`opens_at\` bigint NOT NULL, \`closes_at\` bigint NOT NULL, \`status\` enum('draft','open','closed') NOT NULL, \`min_group_size\` int NOT NULL DEFAULT 5, \`created_by_id\` varchar(36) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_survey_audiences\` (\`survey_id\` varchar(36) NOT NULL, \`team_id\` int NOT NULL DEFAULT 0, \`site_id\` int NOT NULL DEFAULT 0, PRIMARY KEY (\`survey_id\`, \`team_id\`, \`site_id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_survey_invitations\` (\`id\` varchar(36) NOT NULL, \`survey_id\` varchar(36) NOT NULL, \`user_id\` varchar(36) NOT NULL, \`responded\` tinyint NOT NULL DEFAULT 0, \`responded_at\` bigint NULL, UNIQUE INDEX \`UQ_psy_invitation_survey_user\` (\`survey_id\`, \`user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_survey_responses\` (\`id\` varchar(36) NOT NULL, \`survey_id\` varchar(36) NOT NULL, \`site_id\` int NULL, \`team_id\` int NULL, \`submitted_on\` date NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_survey_answers\` (\`response_id\` varchar(36) NOT NULL, \`question_id\` varchar(36) NOT NULL, \`value\` tinyint NOT NULL, PRIMARY KEY (\`response_id\`, \`question_id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`psy_survey_signals\` (\`id\` varchar(36) NOT NULL, \`survey_id\` varchar(36) NOT NULL, \`dimension_id\` varchar(36) NOT NULL, \`hazard_type_id\` varchar(36) NOT NULL, \`group_kind\` enum('site','team') NOT NULL, \`site_id\` int NULL, \`team_id\` int NULL, \`index_value\` decimal(5,1) NOT NULL, \`response_count\` int NOT NULL, \`created_at\` bigint NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`risk_assessment_survey_signals\` (\`risk_assessment_id\` varchar(36) NOT NULL, \`signal_id\` varchar(36) NOT NULL, \`linked_by_id\` varchar(36) NOT NULL, \`linked_at\` bigint NOT NULL, PRIMARY KEY (\`risk_assessment_id\`, \`signal_id\`), UNIQUE INDEX \`UQ_ra_signal\` (\`risk_assessment_id\`, \`signal_id\`)) ENGINE=InnoDB`,
    );

    await queryRunner.query(
      `ALTER TABLE \`psy_survey_templates\` ADD CONSTRAINT \`FK_psy_tpl_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_dimensions\` ADD CONSTRAINT \`FK_psy_dim_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`psy_survey_templates\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_dimensions\` ADD CONSTRAINT \`FK_psy_dim_hazard_type\` FOREIGN KEY (\`hazard_type_id\`) REFERENCES \`hazard_types\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_questions\` ADD CONSTRAINT \`FK_psy_q_dimension\` FOREIGN KEY (\`dimension_id\`) REFERENCES \`psy_dimensions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_surveys\` ADD CONSTRAINT \`FK_psy_survey_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`psy_survey_templates\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_surveys\` ADD CONSTRAINT \`FK_psy_survey_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_audiences\` ADD CONSTRAINT \`FK_psy_aud_survey\` FOREIGN KEY (\`survey_id\`) REFERENCES \`psy_surveys\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_invitations\` ADD CONSTRAINT \`FK_psy_inv_survey\` FOREIGN KEY (\`survey_id\`) REFERENCES \`psy_surveys\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_invitations\` ADD CONSTRAINT \`FK_psy_inv_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_responses\` ADD CONSTRAINT \`FK_psy_resp_survey\` FOREIGN KEY (\`survey_id\`) REFERENCES \`psy_surveys\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_responses\` ADD CONSTRAINT \`FK_psy_resp_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_responses\` ADD CONSTRAINT \`FK_psy_resp_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_answers\` ADD CONSTRAINT \`FK_psy_ans_response\` FOREIGN KEY (\`response_id\`) REFERENCES \`psy_survey_responses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_answers\` ADD CONSTRAINT \`FK_psy_ans_question\` FOREIGN KEY (\`question_id\`) REFERENCES \`psy_questions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` ADD CONSTRAINT \`FK_psy_sig_survey\` FOREIGN KEY (\`survey_id\`) REFERENCES \`psy_surveys\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` ADD CONSTRAINT \`FK_psy_sig_dimension\` FOREIGN KEY (\`dimension_id\`) REFERENCES \`psy_dimensions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` ADD CONSTRAINT \`FK_psy_sig_hazard_type\` FOREIGN KEY (\`hazard_type_id\`) REFERENCES \`hazard_types\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` ADD CONSTRAINT \`FK_psy_sig_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` ADD CONSTRAINT \`FK_psy_sig_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_survey_signals\` ADD CONSTRAINT \`FK_rass_assessment\` FOREIGN KEY (\`risk_assessment_id\`) REFERENCES \`risk_assessments\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_survey_signals\` ADD CONSTRAINT \`FK_rass_signal\` FOREIGN KEY (\`signal_id\`) REFERENCES \`psy_survey_signals\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_survey_signals\` ADD CONSTRAINT \`FK_rass_linked_by\` FOREIGN KEY (\`linked_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_survey_signals\` DROP FOREIGN KEY \`FK_rass_linked_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_survey_signals\` DROP FOREIGN KEY \`FK_rass_signal\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessment_survey_signals\` DROP FOREIGN KEY \`FK_rass_assessment\``,
    );
    await queryRunner.query(`DROP TABLE \`risk_assessment_survey_signals\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` DROP FOREIGN KEY \`FK_psy_sig_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` DROP FOREIGN KEY \`FK_psy_sig_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` DROP FOREIGN KEY \`FK_psy_sig_hazard_type\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` DROP FOREIGN KEY \`FK_psy_sig_dimension\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_signals\` DROP FOREIGN KEY \`FK_psy_sig_survey\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_survey_signals\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_answers\` DROP FOREIGN KEY \`FK_psy_ans_question\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_answers\` DROP FOREIGN KEY \`FK_psy_ans_response\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_survey_answers\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_responses\` DROP FOREIGN KEY \`FK_psy_resp_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_responses\` DROP FOREIGN KEY \`FK_psy_resp_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_responses\` DROP FOREIGN KEY \`FK_psy_resp_survey\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_survey_responses\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_invitations\` DROP FOREIGN KEY \`FK_psy_inv_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_invitations\` DROP FOREIGN KEY \`FK_psy_inv_survey\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_survey_invitations\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_audiences\` DROP FOREIGN KEY \`FK_psy_aud_survey\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_survey_audiences\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_surveys\` DROP FOREIGN KEY \`FK_psy_survey_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_surveys\` DROP FOREIGN KEY \`FK_psy_survey_template\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_surveys\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_questions\` DROP FOREIGN KEY \`FK_psy_q_dimension\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_questions\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_dimensions\` DROP FOREIGN KEY \`FK_psy_dim_hazard_type\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`psy_dimensions\` DROP FOREIGN KEY \`FK_psy_dim_template\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_dimensions\``);
    await queryRunner.query(
      `ALTER TABLE \`psy_survey_templates\` DROP FOREIGN KEY \`FK_psy_tpl_created_by\``,
    );
    await queryRunner.query(`DROP TABLE \`psy_survey_templates\``);

    const raCols: { Field: string }[] = await queryRunner.query(
      `SHOW COLUMNS FROM \`risk_assessments\` LIKE 'site_id'`,
    );
    if (raCols.length) {
      await queryRunner.query(
        `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_site\``,
      );
      await queryRunner.query(
        `ALTER TABLE \`risk_assessments\` DROP COLUMN \`site_id\``,
      );
    }
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP FOREIGN KEY \`FK_users_primary_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP COLUMN \`primary_site_id\``,
    );
    await queryRunner.query(`DROP TABLE \`sites\``);
  }
}