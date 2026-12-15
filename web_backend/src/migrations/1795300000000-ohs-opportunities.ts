import { MigrationInterface, QueryRunner } from 'typeorm';

export class OhsOpportunities1795300000000 implements MigrationInterface {
  name = 'OhsOpportunities1795300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`ohs_opportunities\` (
        \`id\` varchar(36) NOT NULL,
        \`title\` varchar(255) NOT NULL,
        \`description\` text NULL,
        \`benefit\` text NOT NULL,
        \`benefit_level\` enum ('low', 'medium', 'high') NOT NULL,
        \`owner_id\` varchar(255) NOT NULL,
        \`team_id\` int NOT NULL,
        \`risk_assessment_id\` varchar(36) NULL,
        \`target_date\` bigint NULL,
        \`status\` enum ('identified', 'approved', 'in_progress', 'realized', 'not_pursued') NOT NULL DEFAULT 'identified',
        \`status_reason\` text NULL,
        \`closed_at\` bigint NULL,
        \`created_by_id\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` ADD CONSTRAINT \`FK_ohs_opportunities_owner\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` ADD CONSTRAINT \`FK_ohs_opportunities_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` ADD CONSTRAINT \`FK_ohs_opportunities_risk_assessment\` FOREIGN KEY (\`risk_assessment_id\`) REFERENCES \`risk_assessments\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` ADD CONSTRAINT \`FK_ohs_opportunities_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` DROP FOREIGN KEY \`FK_ohs_opportunities_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` DROP FOREIGN KEY \`FK_ohs_opportunities_risk_assessment\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` DROP FOREIGN KEY \`FK_ohs_opportunities_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ohs_opportunities\` DROP FOREIGN KEY \`FK_ohs_opportunities_owner\``,
    );
    await queryRunner.query(`DROP TABLE \`ohs_opportunities\``);
  }
}