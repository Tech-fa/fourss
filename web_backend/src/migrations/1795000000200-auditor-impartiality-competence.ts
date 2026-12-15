import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditorImpartialityCompetence1795000000200
  implements MigrationInterface
{
  name = 'AuditorImpartialityCompetence1795000000200';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` ADD \`impartiality_conflicts\` json NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` ADD \`impartiality_reason\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` ADD \`impartiality_confirmed_by\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` ADD \`impartiality_confirmed_at\` bigint NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_roles\` ADD \`is_lead\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `UPDATE \`audit_roles\` SET \`is_lead\` = 1 WHERE LOWER(\`name\`) = LOWER('Lead Auditor') AND \`deleted\` = 0`,
    );
    await queryRunner.query(
      `CREATE TABLE \`auditor_competence_records\` (\`id\` varchar(36) NOT NULL, \`audit_personnel_id\` varchar(36) NOT NULL, \`kind\` enum ('training', 'lead_auditor_certificate', 'auditor_certificate', 'evaluation') NOT NULL, \`title\` varchar(255) NOT NULL, \`provider\` varchar(255) NULL, \`issued_on\` bigint NULL, \`expires_on\` bigint NULL, \`result\` enum ('satisfactory', 'needs_improvement', 'unsatisfactory') NULL, \`evaluator_user_id\` varchar(255) NULL, \`audit_instance_id\` varchar(36) NULL, \`notes\` text NULL, \`file_id\` varchar(36) NULL, \`created_by\` varchar(255) NOT NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, INDEX \`IDX_acr_personnel\` (\`audit_personnel_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`auditor_competence_records\` ADD CONSTRAINT \`FK_acr_personnel\` FOREIGN KEY (\`audit_personnel_id\`) REFERENCES \`audit_personnels\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`auditor_competence_records\` ADD CONSTRAINT \`FK_acr_file\` FOREIGN KEY (\`file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`auditor_competence_records\` ADD CONSTRAINT \`FK_acr_instance\` FOREIGN KEY (\`audit_instance_id\`) REFERENCES \`audit_instances\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE TABLE \`audit_settings\` (\`id\` int NOT NULL, \`lead_requires_competence\` tinyint NOT NULL DEFAULT 1, \`updated_by\` varchar(255) NULL, \`updated_at\` bigint NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    const now = Date.now();
    await queryRunner.query(
      `INSERT INTO \`audit_settings\` (\`id\`, \`lead_requires_competence\`, \`updated_at\`) VALUES (1, 1, ${now})`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`audit_settings\``);
    await queryRunner.query(
      `ALTER TABLE \`auditor_competence_records\` DROP FOREIGN KEY \`FK_acr_instance\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`auditor_competence_records\` DROP FOREIGN KEY \`FK_acr_file\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`auditor_competence_records\` DROP FOREIGN KEY \`FK_acr_personnel\``,
    );
    await queryRunner.query(`DROP TABLE \`auditor_competence_records\``);
    await queryRunner.query(`ALTER TABLE \`audit_roles\` DROP COLUMN \`is_lead\``);
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` DROP COLUMN \`impartiality_confirmed_at\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` DROP COLUMN \`impartiality_confirmed_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` DROP COLUMN \`impartiality_reason\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`audit_team_members\` DROP COLUMN \`impartiality_conflicts\``,
    );
  }
}