import { MigrationInterface, QueryRunner } from 'typeorm';

export class PurgeLog1794498890070 implements MigrationInterface {
  name = 'PurgeLog1794498890070';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`purge_log\` (
        \`id\` varchar(36) NOT NULL,
        \`record_type\` varchar(64) NOT NULL,
        \`record_id\` varchar(64) NOT NULL,
        \`title_snapshot\` varchar(500) NOT NULL,
        \`reason\` text NOT NULL,
        \`purged_by\` varchar(255) NOT NULL,
        \`purged_at\` bigint NOT NULL,
        \`files_removed\` int NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_purge_log_purged_by\` FOREIGN KEY (\`purged_by\`) REFERENCES \`users\` (\`id\`)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `purge_log`');
  }
}