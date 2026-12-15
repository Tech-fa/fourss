import { MigrationInterface, QueryRunner } from 'typeorm';

export class LegalPackReview1795100000002 implements MigrationInterface {
  name = 'LegalPackReview1795100000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`legal_instruments\`
        ADD \`pack_key\` varchar(100) NULL,
        ADD \`pack_version\` varchar(20) NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX \`UQ_legal_instruments_pack_key\` ON \`legal_instruments\` (\`pack_key\`)
    `);
    await queryRunner.query(`
      ALTER TABLE \`legal_requirements\`
        ADD \`pack_key\` varchar(100) NULL,
        ADD \`sector\` enum('all','industrial','construction') NULL,
        ADD \`review_status\` enum('pending','accepted','rejected') NOT NULL DEFAULT 'accepted',
        ADD \`review_note\` text NULL,
        ADD \`reviewed_by_id\` varchar(255) NULL,
        ADD \`reviewed_at\` bigint NULL,
        ADD \`rejection_reason\` text NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX \`UQ_legal_requirements_pack_key\` ON \`legal_requirements\` (\`pack_key\`)
    `);
    await queryRunner.query(`
      ALTER TABLE \`legal_requirements\`
        MODIFY \`applicability\` enum('applicable','partly','not_applicable') NULL,
        MODIFY \`owner_id\` varchar(255) NULL,
        MODIFY \`team_id\` int NULL
    `);
    await queryRunner.query(`
      UPDATE \`legal_requirements\` SET \`review_status\` = 'accepted' WHERE \`review_status\` IS NULL OR \`review_status\` = 'accepted'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`legal_requirements\`
        MODIFY \`team_id\` int NOT NULL,
        MODIFY \`owner_id\` varchar(255) NOT NULL,
        MODIFY \`applicability\` enum('applicable','partly','not_applicable') NOT NULL
    `);
    await queryRunner.query(`
      DROP INDEX \`UQ_legal_requirements_pack_key\` ON \`legal_requirements\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`legal_requirements\`
        DROP COLUMN \`rejection_reason\`,
        DROP COLUMN \`reviewed_at\`,
        DROP COLUMN \`reviewed_by_id\`,
        DROP COLUMN \`review_note\`,
        DROP COLUMN \`review_status\`,
        DROP COLUMN \`sector\`,
        DROP COLUMN \`pack_key\`
    `);
    await queryRunner.query(`
      DROP INDEX \`UQ_legal_instruments_pack_key\` ON \`legal_instruments\`
    `);
    await queryRunner.query(`
      ALTER TABLE \`legal_instruments\`
        DROP COLUMN \`pack_version\`,
        DROP COLUMN \`pack_key\`
    `);
  }
}