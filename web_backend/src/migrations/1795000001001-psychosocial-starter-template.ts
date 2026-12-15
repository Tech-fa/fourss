import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import {
  HAZARD_TYPE_NAME_BY_DIMENSION_CODE,
  STARTER_DIMENSIONS,
  STARTER_TEMPLATE_NAME,
} from '../psychosocial-survey/starter-template.seed';

const STARTER_TEMPLATE_ID = '00000000-0000-4000-8000-000000000210';

export class PsychosocialStarterTemplate1795000001001 implements MigrationInterface {
  name = 'PsychosocialStarterTemplate1795000001001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const existing = await queryRunner.query(
      `SELECT id FROM psy_survey_templates WHERE id = ? OR (LOWER(name) = LOWER(?) AND deleted = 0) LIMIT 1`,
      [STARTER_TEMPLATE_ID, STARTER_TEMPLATE_NAME],
    );
    if (existing.length) {
      return;
    }
    const users = await queryRunner.query(
      `SELECT id FROM users WHERE deleted = 0 ORDER BY created_at ASC LIMIT 1`,
    );
    const createdById = users[0]?.id;
    if (!createdById) {
      return;
    }
    const now = Date.now();
    const hazardTypeIdByName = new Map<string, string>();
    const ensureHazardType = async (name: string): Promise<string> => {
      const cached = hazardTypeIdByName.get(name);
      if (cached) return cached;
      const row = await queryRunner.query(
        `SELECT id FROM hazard_types WHERE LOWER(name) = LOWER(?) AND deleted = 0 LIMIT 1`,
        [name],
      );
      if (row.length) {
        hazardTypeIdByName.set(name, row[0].id);
        return row[0].id;
      }
      const id = uuidv4();
      await queryRunner.query(
        `INSERT INTO hazard_types (id, name, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, 0)`,
        [id, name, now, now],
      );
      hazardTypeIdByName.set(name, id);
      return id;
    };

    await queryRunner.query(
      `INSERT INTO psy_survey_templates (id, name, description, created_by_id, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        STARTER_TEMPLATE_ID,
        STARTER_TEMPLATE_NAME,
        'Starter psychosocial pulse survey (D3).',
        createdById,
        now,
        now,
      ],
    );

    let sortOrder = 0;
    for (const dim of STARTER_DIMENSIONS) {
      const hazardName =
        HAZARD_TYPE_NAME_BY_DIMENSION_CODE[dim.code] ?? 'Psychosocial';
      const hazardTypeId = await ensureHazardType(hazardName);
      const dimensionId = uuidv4();
      await queryRunner.query(
        `INSERT INTO psy_dimensions (id, template_id, code, name, hazard_type_id, adverse_threshold, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          dimensionId,
          STARTER_TEMPLATE_ID,
          dim.code,
          dim.name,
          hazardTypeId,
          dim.adverseThreshold,
          sortOrder++,
        ],
      );
      let qOrder = 0;
      for (const q of dim.questions) {
        await queryRunner.query(
          `INSERT INTO psy_questions (id, dimension_id, code, text, reverse, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
          [
            uuidv4(),
            dimensionId,
            q.code,
            q.text,
            q.reverse ? 1 : 0,
            qOrder++,
          ],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM psy_survey_templates WHERE id = ?`, [
      STARTER_TEMPLATE_ID,
    ]);
  }
}