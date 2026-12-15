import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  BUILTIN_SCALE_CONFORMITY_ID,
  BUILTIN_TEMPLATE_ID,
} from '../gap/gap-builtin';
import {
  ISO_GAP_TEMPLATE_NAME,
  ISO_GAP_TEMPLATE_SEED,
} from '../gap/seed/iso45001-gap-template';

export class GapBuiltinTemplate1795100000001 implements MigrationInterface {
  name = 'GapBuiltinTemplate1795100000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const isoVersions = (await queryRunner.query(
      `SELECT id FROM standard_versions WHERE \`key\` = 'iso-45001-2018' AND deleted = 0 LIMIT 1`,
    )) as { id: string }[];
    const isoVersionId = isoVersions[0]?.id;
    if (!isoVersionId) {
      throw new Error(
        'GapBuiltinTemplate1795100000001: ISO 45001:2018 standard version missing — run WI-2004 seed migration first',
      );
    }

    const users = (await queryRunner.query(
      `SELECT id FROM users ORDER BY created_at ASC LIMIT 1`,
    )) as { id: string }[];
    const seedUser = users[0]?.id ?? 'seed';
    const now = Date.now();

    await queryRunner.query(
      `INSERT INTO gap_templates
        (id, standard_version_id, name, description, scale_id, two_part, implemented_window_months, status, built_in, created_by, created_at, updated_at, deleted)
       VALUES (?, ?, ?, NULL, ?, 1, 12, 'published', 1, ?, ?, ?, 0)`,
      [
        BUILTIN_TEMPLATE_ID,
        isoVersionId,
        ISO_GAP_TEMPLATE_NAME,
        BUILTIN_SCALE_CONFORMITY_ID,
        seedUser,
        now,
        now,
      ],
    );

    for (const entry of ISO_GAP_TEMPLATE_SEED) {
      const parts = entry.clauseRef.split(':');
      if (parts.length !== 2) {
        throw new Error(`Invalid clause ref ${entry.clauseRef}`);
      }
      const clauseNumber = parts[1];
      const clauseRows = (await queryRunner.query(
        `SELECT id FROM clauses WHERE standard_version_id = ? AND number = ? AND deleted = 0 LIMIT 1`,
        [isoVersionId, clauseNumber],
      )) as { id: string }[];
      const clauseId = clauseRows[0]?.id;
      if (!clauseId) {
        throw new Error(
          `GapBuiltinTemplate1795100000001: clause number ${clauseNumber} not found for ref ${entry.clauseRef}`,
        );
      }

      let diId: string | null = null;
      if (entry.documentedInformationKey) {
        const diRows = (await queryRunner.query(
          `SELECT id FROM clause_documented_information
           WHERE clause_id = ? AND \`key\` = ? AND deleted = 0 LIMIT 1`,
          [clauseId, entry.documentedInformationKey],
        )) as { id: string }[];
        diId = diRows[0]?.id ?? null;
        if (!diId) {
          throw new Error(
            `GapBuiltinTemplate1795100000001: documented information key ${entry.documentedInformationKey} missing on clause ${clauseNumber}`,
          );
        }
      }

      await queryRunner.query(
        `INSERT INTO gap_questions
          (id, template_id, clause_id, clause_documented_information_id, text, guidance, sort_order, created_at, updated_at, deleted)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          uuidv4(),
          BUILTIN_TEMPLATE_ID,
          clauseId,
          diId,
          entry.text,
          entry.guidance ?? null,
          entry.sortOrder,
          now,
          now,
        ],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM gap_questions WHERE template_id = ?`,
      [BUILTIN_TEMPLATE_ID],
    );
    await queryRunner.query(`DELETE FROM gap_templates WHERE id = ?`, [
      BUILTIN_TEMPLATE_ID,
    ]);
  }
}