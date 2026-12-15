import { MigrationInterface, QueryRunner } from 'typeorm';

export class DocumentReviewCycle1795500000000 implements MigrationInterface {
  name = 'DocumentReviewCycle1795500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`review_frequency_months\` int NOT NULL DEFAULT 12`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` CHANGE \`due_date\` \`next_review_date\` bigint NULL`,
    );
    await queryRunner.query(
      `UPDATE \`documents\` SET \`next_review_date\` = NULL WHERE \`next_review_date\` = 0`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`last_reviewed_at\` bigint NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`owner_id\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`site_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`ohsa_policy\` enum('ohs_policy','workplace_violence_policy','workplace_harassment_policy') NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD \`requires_posting\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE \`document_versions\` ADD \`published_at\` bigint NULL`,
    );

    await queryRunner.query(`
      UPDATE document_versions dv
      LEFT JOIN (
        SELECT dc.document_version_id AS version_id,
          MAX(da.created_date) AS published_at
        FROM document_contributors dc
        INNER JOIN document_actions da ON da.document_contributor_id = dc.id
        WHERE da.type IN ('published', 'approved', 'override_approved')
        GROUP BY dc.document_version_id
      ) pub ON pub.version_id = dv.id
      SET dv.published_at = COALESCE(
        pub.published_at,
        CASE
          WHEN dv.status IN ('published', 'obsolete') THEN dv.created_at
          ELSE NULL
        END
      )
    `);

    await queryRunner.query(`
      UPDATE documents d
      INNER JOIN document_versions cv ON cv.document_id = d.id
        AND cv.version_number = d.current_version
        AND cv.status = 'published'
      SET d.approval_date = cv.published_at
      WHERE cv.published_at IS NOT NULL
    `);

    await queryRunner.query(`
      UPDATE documents SET owner_id = created_by WHERE owner_id IS NULL
    `);

    await queryRunner.query(`
      UPDATE documents d
      INNER JOIN document_versions cv ON cv.document_id = d.id
        AND cv.version_number = d.current_version
        AND cv.status = 'published'
      SET d.next_review_date = UNIX_TIMESTAMP(
        CONVERT_TZ(
          DATE_ADD(
            DATE(CONVERT_TZ(FROM_UNIXTIME(cv.published_at / 1000), '+00:00', 'America/Toronto')),
            INTERVAL 12 MONTH
          ),
          'America/Toronto',
          '+00:00'
        )
      ) * 1000 + MOD(cv.published_at, 1000)
      WHERE d.next_review_date IS NULL AND cv.published_at IS NOT NULL
    `);

    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD CONSTRAINT \`FK_documents_owner\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` ADD CONSTRAINT \`FK_documents_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(`
      CREATE TABLE \`document_reviews\` (
        \`id\` varchar(36) NOT NULL,
        \`document_id\` varchar(255) NOT NULL,
        \`document_version_id\` int NOT NULL,
        \`outcome\` enum('no_change','revise') NOT NULL,
        \`reviewer_id\` varchar(255) NOT NULL,
        \`reviewed_at\` bigint NOT NULL,
        \`comment\` text NOT NULL,
        \`reason\` text NULL,
        \`next_review_before\` bigint NULL,
        \`next_review_after\` bigint NULL,
        \`change_request_id\` int NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_document_reviews_document\` (\`document_id\`),
        CONSTRAINT \`FK_document_reviews_document\` FOREIGN KEY (\`document_id\`) REFERENCES \`documents\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_document_reviews_version\` FOREIGN KEY (\`document_version_id\`) REFERENCES \`document_versions\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_document_reviews_reviewer\` FOREIGN KEY (\`reviewer_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_document_reviews_cr\` FOREIGN KEY (\`change_request_id\`) REFERENCES \`change_requests\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      UPDATE reminder_rules
      SET anchor_key = 'next_review_date'
      WHERE source_key = 'document' AND anchor_key = 'due_date'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE reminder_rules
      SET anchor_key = 'due_date'
      WHERE source_key = 'document' AND anchor_key = 'next_review_date'
    `);

    await queryRunner.query(`DROP TABLE IF EXISTS \`document_reviews\``);

    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP FOREIGN KEY \`FK_documents_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP FOREIGN KEY \`FK_documents_owner\``,
    );

    await queryRunner.query(
      `UPDATE documents SET next_review_date = 0 WHERE next_review_date IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` CHANGE \`next_review_date\` \`due_date\` bigint NULL`,
    );

    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP COLUMN \`requires_posting\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP COLUMN \`ohsa_policy\``,
    );
    await queryRunner.query(`ALTER TABLE \`documents\` DROP COLUMN \`site_id\``);
    await queryRunner.query(`ALTER TABLE \`documents\` DROP COLUMN \`owner_id\``);
    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP COLUMN \`last_reviewed_at\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`documents\` DROP COLUMN \`review_frequency_months\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`document_versions\` DROP COLUMN \`published_at\``,
    );
  }
}