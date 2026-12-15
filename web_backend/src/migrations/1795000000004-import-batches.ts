import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImportBatches1795000000004 implements MigrationInterface {
  name = 'ImportBatches1795000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`import_batches\` (
        \`id\` varchar(36) NOT NULL,
        \`kind\` varchar(64) NOT NULL,
        \`status\` enum('preview','committed','discarded','expired') NOT NULL,
        \`file_name\` varchar(255) NOT NULL,
        \`row_count\` int NOT NULL,
        \`error_count\` int NOT NULL,
        \`rows\` json NOT NULL,
        \`summary\` json NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`committed_at\` bigint NULL,
        \`expires_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_import_batches_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\` (\`id\`)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `import_batches`');
  }
}