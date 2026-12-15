import { MigrationInterface, QueryRunner } from 'typeorm';

export class OhsMeetings1795400000000 implements MigrationInterface {
  name = 'OhsMeetings1795400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`ohs_meetings\` (
        \`id\` varchar(36) NOT NULL,
        \`title\` varchar(255) NOT NULL,
        \`year\` int NOT NULL,
        \`meeting_date\` bigint NOT NULL,
        \`location\` varchar(255) NOT NULL,
        \`site_id\` varchar(36) NULL,
        \`team_id\` int NOT NULL,
        \`format\` enum('in_person', 'virtual', 'hybrid') NOT NULL,
        \`leader_id\` varchar(255) NOT NULL,
        \`status\` enum('planned', 'held', 'minutes_approved') NOT NULL DEFAULT 'planned',
        \`minutes\` text NULL,
        \`minutes_file_id\` varchar(36) NULL,
        \`approved_by_id\` varchar(255) NULL,
        \`approved_at\` bigint NULL,
        \`created_by_id\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`ohs_meeting_agenda_items\` (
        \`id\` varchar(36) NOT NULL,
        \`meeting_id\` varchar(36) NOT NULL,
        \`sort_order\` int NOT NULL,
        \`topic\` text NOT NULL,
        \`presenter\` varchar(255) NULL,
        \`minutes_allotted\` int NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`ohs_meeting_attendees\` (
        \`id\` varchar(36) NOT NULL,
        \`meeting_id\` varchar(36) NOT NULL,
        \`user_id\` varchar(255) NULL,
        \`external_name\` varchar(255) NULL,
        \`invited\` tinyint NOT NULL DEFAULT 1,
        \`attended\` tinyint NOT NULL DEFAULT 0,
        \`attendance_mode\` enum('in_person', 'virtual') NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`ohs_meeting_inputs\` (
        \`id\` varchar(36) NOT NULL,
        \`meeting_id\` varchar(36) NOT NULL,
        \`raised_by_user_id\` varchar(255) NULL,
        \`raised_by_name\` varchar(255) NULL,
        \`anonymous\` tinyint NOT NULL DEFAULT 0,
        \`is_worker\` tinyint NOT NULL DEFAULT 1,
        \`input\` text NOT NULL,
        \`response\` text NULL,
        \`responded_by_id\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );

    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` ADD CONSTRAINT \`FK_ohs_meetings_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` ADD CONSTRAINT \`FK_ohs_meetings_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` ADD CONSTRAINT \`FK_ohs_meetings_leader\` FOREIGN KEY (\`leader_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` ADD CONSTRAINT \`FK_ohs_meetings_minutes_file\` FOREIGN KEY (\`minutes_file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` ADD CONSTRAINT \`FK_ohs_meetings_approved_by\` FOREIGN KEY (\`approved_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` ADD CONSTRAINT \`FK_ohs_meetings_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_agenda_items\` ADD CONSTRAINT \`FK_ohs_meeting_agenda_meeting\` FOREIGN KEY (\`meeting_id\`) REFERENCES \`ohs_meetings\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_attendees\` ADD CONSTRAINT \`FK_ohs_meeting_attendee_meeting\` FOREIGN KEY (\`meeting_id\`) REFERENCES \`ohs_meetings\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_attendees\` ADD CONSTRAINT \`FK_ohs_meeting_attendee_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_inputs\` ADD CONSTRAINT \`FK_ohs_meeting_input_meeting\` FOREIGN KEY (\`meeting_id\`) REFERENCES \`ohs_meetings\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_inputs\` ADD CONSTRAINT \`FK_ohs_meeting_input_raised_by\` FOREIGN KEY (\`raised_by_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_inputs\` ADD CONSTRAINT \`FK_ohs_meeting_input_responded_by\` FOREIGN KEY (\`responded_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_ohs_meeting_attendee_user\` ON \`ohs_meeting_attendees\` (\`meeting_id\`, \`user_id\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX \`UQ_ohs_meeting_attendee_user\` ON \`ohs_meeting_attendees\``);
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_inputs\` DROP FOREIGN KEY \`FK_ohs_meeting_input_responded_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_inputs\` DROP FOREIGN KEY \`FK_ohs_meeting_input_raised_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_inputs\` DROP FOREIGN KEY \`FK_ohs_meeting_input_meeting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_attendees\` DROP FOREIGN KEY \`FK_ohs_meeting_attendee_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_attendees\` DROP FOREIGN KEY \`FK_ohs_meeting_attendee_meeting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meeting_agenda_items\` DROP FOREIGN KEY \`FK_ohs_meeting_agenda_meeting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` DROP FOREIGN KEY \`FK_ohs_meetings_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` DROP FOREIGN KEY \`FK_ohs_meetings_approved_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` DROP FOREIGN KEY \`FK_ohs_meetings_minutes_file\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` DROP FOREIGN KEY \`FK_ohs_meetings_leader\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` DROP FOREIGN KEY \`FK_ohs_meetings_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_meetings\` DROP FOREIGN KEY \`FK_ohs_meetings_site\``,
    );
    await queryRunner.query(`DROP TABLE \`ohs_meeting_inputs\``);
    await queryRunner.query(`DROP TABLE \`ohs_meeting_attendees\``);
    await queryRunner.query(`DROP TABLE \`ohs_meeting_agenda_items\``);
    await queryRunner.query(`DROP TABLE \`ohs_meetings\``);
  }
}