import { MigrationInterface, QueryRunner } from 'typeorm';

export class ConsultationRecords1794498890068 implements MigrationInterface {
  name = 'ConsultationRecords1794498890068';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`consultation_records\` (\`id\` varchar(36) NOT NULL, \`record_type\` varchar(50) NOT NULL, \`record_id\` varchar(36) NOT NULL, \`topic\` varchar(255) NOT NULL, \`iso_item\` enum ('consult_interested_parties', 'consult_policy', 'consult_roles', 'consult_legal_requirements', 'consult_objectives', 'consult_outsourcing_contractors', 'consult_monitoring', 'consult_audit_programme', 'consult_improvement', 'participate_mechanisms', 'participate_hazard_identification', 'participate_hazard_actions', 'participate_competence_training', 'participate_communication', 'participate_controls', 'participate_investigations') NOT NULL, \`method\` enum ('meeting', 'survey', 'toolbox_talk', 'committee', 'interview', 'other') NOT NULL, \`held_at\` bigint NOT NULL, \`site_id\` varchar(36) NULL, \`input_received\` text NULL, \`response\` text NULL, \`team_id\` int NOT NULL, \`created_by_id\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, INDEX \`IDX_consultation_records_parent\` (\`record_type\`, \`record_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`consultation_participants\` (\`id\` varchar(36) NOT NULL, \`consultation_record_id\` varchar(36) NOT NULL, \`user_id\` varchar(255) NULL, \`name\` varchar(255) NULL, \`non_managerial\` tinyint NOT NULL, \`worker_representative\` tinyint NOT NULL DEFAULT 0, \`role_note\` varchar(255) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_records\` ADD CONSTRAINT \`FK_consultation_records_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_records\` ADD CONSTRAINT \`FK_consultation_records_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_participants\` ADD CONSTRAINT \`FK_consultation_participants_record\` FOREIGN KEY (\`consultation_record_id\`) REFERENCES \`consultation_records\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_participants\` ADD CONSTRAINT \`FK_consultation_participants_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`consultation_participants\` DROP FOREIGN KEY \`FK_consultation_participants_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_participants\` DROP FOREIGN KEY \`FK_consultation_participants_record\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_records\` DROP FOREIGN KEY \`FK_consultation_records_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`consultation_records\` DROP FOREIGN KEY \`FK_consultation_records_team\``,
    );
    await queryRunner.query(`DROP TABLE \`consultation_participants\``);
    await queryRunner.query(`DROP TABLE \`consultation_records\``);
  }
}