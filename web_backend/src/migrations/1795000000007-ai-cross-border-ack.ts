import { MigrationInterface, QueryRunner } from 'typeorm';

export class AiCrossBorderAck1795000000007 implements MigrationInterface {
  name = 'AiCrossBorderAck1795000000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`ai_settings\`
      ADD \`cross_border_acknowledged_by\` varchar(255) NULL,
      ADD \`cross_border_acknowledged_at\` bigint NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`ai_settings\`
      DROP COLUMN \`cross_border_acknowledged_by\`,
      DROP COLUMN \`cross_border_acknowledged_at\`
    `);
  }
}