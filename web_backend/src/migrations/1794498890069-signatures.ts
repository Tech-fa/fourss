import { MigrationInterface, QueryRunner } from 'typeorm';

export class Signatures1794498890069 implements MigrationInterface {
  name = 'Signatures1794498890069';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`signatures\` (
        \`id\` varchar(36) NOT NULL,
        \`record_type\` varchar(64) NOT NULL,
        \`record_id\` varchar(64) NOT NULL,
        \`record_version\` varchar(64) NOT NULL,
        \`signer_id\` varchar(255) NOT NULL,
        \`signer_name\` varchar(255) NOT NULL,
        \`signed_at\` bigint NOT NULL,
        \`meaning\` varchar(32) NOT NULL,
        \`method\` enum('click', 'typed', 'drawn') NOT NULL,
        \`typed_name\` varchar(255) NULL,
        \`image_data\` mediumtext NULL,
        \`content_hash\` char(64) NULL,
        \`ip_address\` varchar(45) NULL,
        \`user_agent\` varchar(512) NULL,
        \`created_at\` bigint NOT NULL,
        INDEX \`IDX_signatures_record\` (\`record_type\`, \`record_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`signatures\` ADD CONSTRAINT \`FK_signatures_signer\` FOREIGN KEY (\`signer_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`signatures\` DROP FOREIGN KEY \`FK_signatures_signer\``,
    );
    await queryRunner.query(`DROP TABLE \`signatures\``);
  }
}