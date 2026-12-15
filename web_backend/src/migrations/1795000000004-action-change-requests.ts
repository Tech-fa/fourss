import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionChangeRequests1795000000004 implements MigrationInterface {
  name = 'ActionChangeRequests1795000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`action_change_requests\` (
        \`id\` varchar(36) NOT NULL,
        \`action_id\` varchar(36) NOT NULL,
        \`type\` enum ('due_date', 'owner') NOT NULL,
        \`requested_by_id\` varchar(255) NOT NULL,
        \`proposed_due_date\` bigint NULL,
        \`proposed_owner_id\` varchar(255) NULL,
        \`previous_due_date\` bigint NULL,
        \`previous_owner_id\` varchar(255) NULL,
        \`reason\` text NOT NULL,
        \`status\` enum ('pending', 'approved', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
        \`decided_by_id\` varchar(255) NULL,
        \`decided_at\` bigint NULL,
        \`decision_note\` text NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` ADD CONSTRAINT \`FK_action_change_requests_action\` FOREIGN KEY (\`action_id\`) REFERENCES \`immediate_actions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` ADD CONSTRAINT \`FK_action_change_requests_requested_by\` FOREIGN KEY (\`requested_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` ADD CONSTRAINT \`FK_action_change_requests_proposed_owner\` FOREIGN KEY (\`proposed_owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` ADD CONSTRAINT \`FK_action_change_requests_decided_by\` FOREIGN KEY (\`decided_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE INDEX \`IDX_action_change_requests_action_status\` ON \`action_change_requests\` (\`action_id\`, \`status\`, \`type\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`IDX_action_change_requests_action_status\` ON \`action_change_requests\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` DROP FOREIGN KEY \`FK_action_change_requests_decided_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` DROP FOREIGN KEY \`FK_action_change_requests_proposed_owner\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` DROP FOREIGN KEY \`FK_action_change_requests_requested_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`action_change_requests\` DROP FOREIGN KEY \`FK_action_change_requests_action\``,
    );
    await queryRunner.query(`DROP TABLE \`action_change_requests\``);
  }
}