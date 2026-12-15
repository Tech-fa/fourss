import { MigrationInterface, QueryRunner } from "typeorm";

export class DocumentVersionRevisionKind1794498890068
  implements MigrationInterface
{
  name = "DocumentVersionRevisionKind1794498890068";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`document_versions\` ADD \`revision_kind\` enum('major','minor') NOT NULL DEFAULT 'major'`,
    );
    await queryRunner.query(
      `UPDATE \`document_versions\` SET \`reason_for_change\` = 'Initial issue' WHERE \`version_number\` = 1 AND (\`reason_for_change\` IS NULL OR \`reason_for_change\` = '')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`document_versions\` DROP COLUMN \`revision_kind\``,
    );
  }
}