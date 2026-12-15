import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionEngine1795000000003 implements MigrationInterface {
  name = 'ActionEngine1795000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`parent_type\` varchar(32) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`parent_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`priority\` enum ('low', 'medium', 'high') NOT NULL DEFAULT 'medium'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`hierarchy_level\` enum ('elimination', 'substitution', 'engineering', 'administrative', 'ppe') NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`hierarchy_justification\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`verifier_id\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD \`verification_note\` text NULL`,
    );

    await queryRunner.query(
      `UPDATE \`immediate_actions\` SET \`parent_type\` = 'nc', \`parent_id\` = \`nc_id\` WHERE \`nc_id\` IS NOT NULL`,
    );
    await queryRunner.query(
      `UPDATE \`immediate_actions\` SET \`parent_type\` = 'risk', \`parent_id\` = \`risk_id\` WHERE \`risk_id\` IS NOT NULL`,
    );

    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` MODIFY \`parent_type\` varchar(32) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` MODIFY \`parent_id\` varchar(36) NOT NULL`,
    );

    await queryRunner.query(
      `CREATE INDEX \`IDX_immediate_actions_parent\` ON \`immediate_actions\` (\`parent_type\`, \`parent_id\`)`,
    );

    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` ADD CONSTRAINT \`FK_immediate_actions_verifier\` FOREIGN KEY (\`verifier_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP FOREIGN KEY \`FK_immediate_actions_verifier\``,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_immediate_actions_parent\` ON \`immediate_actions\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`verification_note\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`verifier_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`hierarchy_justification\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`hierarchy_level\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`priority\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`parent_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`immediate_actions\` DROP COLUMN \`parent_type\``,
    );
  }
}