import { MigrationInterface, QueryRunner } from 'typeorm';
import { ImmediateActionStatus } from '../common/immediate-action.entity';
import { NCCorrectiveActionStatus } from '../non-conformities/entities/nc-corrective-action.entity';
import { REMINDER_SOURCE } from '../reminders/reminder.logic';

const ESC_IA_L1 = 'e2010000-0001-4000-8000-000000000001';
const ESC_IA_L2 = 'e2010000-0002-4000-8000-000000000002';
const ESC_CA_L1 = 'e2010000-0003-4000-8000-000000000003';
const ESC_CA_L2 = 'e2010000-0004-4000-8000-000000000004';

export class ReminderDelivery1794498890068 implements MigrationInterface {
  name = 'ReminderDelivery1794498890068';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS \`sites\` (\`id\` varchar(36) NOT NULL, \`owner_user_id\` varchar(255) NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`manager_id\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`reminder_delivery\` enum ('immediate', 'daily_digest') NOT NULL DEFAULT 'immediate'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`site_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD \`site_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`reminder_deliveries\` DROP FOREIGN KEY \`FK_reminder_deliveries_rule\``,
    );
    await queryRunner.query(
      `CREATE TABLE \`reminder_escalations\` (\`id\` varchar(36) NOT NULL, \`source_key\` varchar(64) NOT NULL, \`anchor_key\` varchar(64) NOT NULL, \`level\` tinyint NOT NULL, \`overdue_days\` int NOT NULL, \`recipient_keys\` json NOT NULL, \`status_keys\` json NOT NULL, \`enabled\` tinyint NOT NULL DEFAULT 1, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`IDX_reminder_escalations_level\` (\`source_key\`, \`anchor_key\`, \`level\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`reminder_sends\` (\`id\` varchar(36) NOT NULL, \`delivery_id\` varchar(36) NULL, \`rule_id\` varchar(36) NULL, \`escalation_id\` varchar(36) NULL, \`source_key\` varchar(64) NOT NULL, \`entity_id\` varchar(255) NOT NULL, \`title_snapshot\` varchar(255) NOT NULL, \`recipient_user_id\` varchar(255) NULL, \`recipient_email\` varchar(255) NOT NULL, \`channel\` enum ('email', 'in_app', 'digest') NOT NULL, \`kind\` enum ('reminder', 'escalation') NOT NULL, \`escalation_level\` tinyint NULL, \`anchor_day\` varchar(10) NOT NULL, \`sent_at\` bigint NOT NULL, INDEX \`IDX_reminder_sends_sent_at\` (\`sent_at\`), INDEX \`IDX_reminder_sends_recipient\` (\`recipient_user_id\`, \`sent_at\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    const now = Date.now();
    await queryRunner.query(
      `INSERT INTO \`reminder_escalations\` (\`id\`, \`source_key\`, \`anchor_key\`, \`level\`, \`overdue_days\`, \`recipient_keys\`, \`status_keys\`, \`enabled\`, \`created_at\`, \`updated_at\`, \`deleted\`) VALUES ` +
        `('${ESC_IA_L1}', '${REMINDER_SOURCE.immediateAction}', 'due_date', 1, 7, CAST('[\"manager\",\"site_owner\"]' AS JSON), CAST('[\"${ImmediateActionStatus.OPEN}\",\"${ImmediateActionStatus.REJECTED}\"]' AS JSON), 1, ${now}, ${now}, 0),` +
        `('${ESC_IA_L2}', '${REMINDER_SOURCE.immediateAction}', 'due_date', 2, 14, CAST('[\"top_management\"]' AS JSON), CAST('[\"${ImmediateActionStatus.OPEN}\",\"${ImmediateActionStatus.REJECTED}\"]' AS JSON), 1, ${now}, ${now}, 0),` +
        `('${ESC_CA_L1}', '${REMINDER_SOURCE.correctiveAction}', 'due_date', 1, 7, CAST('[\"manager\",\"site_owner\"]' AS JSON), CAST('[\"${NCCorrectiveActionStatus.OPEN}\",\"${NCCorrectiveActionStatus.APPLIED}\"]' AS JSON), 1, ${now}, ${now}, 0),` +
        `('${ESC_CA_L2}', '${REMINDER_SOURCE.correctiveAction}', 'due_date', 2, 14, CAST('[\"top_management\"]' AS JSON), CAST('[\"${NCCorrectiveActionStatus.OPEN}\",\"${NCCorrectiveActionStatus.APPLIED}\"]' AS JSON), 1, ${now}, ${now}, 0)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`reminder_sends\``);
    await queryRunner.query(`DROP TABLE \`reminder_escalations\``);
    await queryRunner.query(
      `ALTER TABLE \`reminder_deliveries\` ADD CONSTRAINT \`FK_reminder_deliveries_rule\` FOREIGN KEY (\`rule_id\`) REFERENCES \`reminder_rules\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP COLUMN \`site_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`site_id\``,
    );
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`reminder_delivery\``);
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`manager_id\``);
    await queryRunner.query(`DROP TABLE \`sites\``);
  }
}