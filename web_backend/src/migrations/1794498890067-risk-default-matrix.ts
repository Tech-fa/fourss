import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { DEFAULT_MATRIX, DEFAULT_MATRIX_TITLE } from '../risk/default-matrix.seed';

export class RiskDefaultMatrix1794498890067 implements MigrationInterface {
  name = 'RiskDefaultMatrix1794498890067';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const existing = await queryRunner.query(
      `SELECT id FROM risk_settings WHERE LOWER(title) = LOWER(?) AND deleted = 0 LIMIT 1`,
      [DEFAULT_MATRIX_TITLE],
    );
    if (existing.length) {
      return;
    }
    const now = Date.now();
    const settingId = uuidv4();
    await queryRunner.query(
      `INSERT INTO risk_settings (id, title, review, operation_threshold, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        settingId,
        DEFAULT_MATRIX_TITLE,
        DEFAULT_MATRIX.review,
        DEFAULT_MATRIX.operationThreshold,
        now,
        now,
      ],
    );
    const rangeIds = new Map<string, string>();
    for (const band of DEFAULT_MATRIX.ranges) {
      const rangeRow = await queryRunner.query(
        `SELECT id FROM risk_ranges WHERE LOWER(title) = LOWER(?) AND deleted = 0 LIMIT 1`,
        [band.title],
      );
      let rangeId: string;
      if (rangeRow.length) {
        rangeId = rangeRow[0].id;
      } else {
        rangeId = uuidv4();
        await queryRunner.query(
          `INSERT INTO risk_ranges (id, title, colour, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, 0)`,
          [rangeId, band.title, band.colour, now, now],
        );
      }
      rangeIds.set(band.title, rangeId);
      await queryRunner.query(
        `INSERT INTO risk_range_scales (id, setting_id, range_id, min, max, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), settingId, rangeId, band.min, band.max, now, now],
      );
    }
    for (const factor of DEFAULT_MATRIX.factors) {
      const factorId = uuidv4();
      await queryRunner.query(
        `INSERT INTO risk_factors (id, title, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, 0)`,
        [factorId, factor.title, now, now],
      );
      await queryRunner.query(
        `INSERT INTO risk_setting_factor_scales (id, risk_setting_id, risk_factor_id, weight, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [uuidv4(), settingId, factorId, factor.weight, now, now],
      );
      for (const scale of factor.scales) {
        await queryRunner.query(
          `INSERT INTO risk_factor_scales (id, factor_id, scale, scale_name, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?, 0)`,
          [uuidv4(), factorId, scale.scale, scale.scaleName, now, now],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const rows = await queryRunner.query(
      `SELECT id FROM risk_settings WHERE LOWER(title) = LOWER(?) AND deleted = 0`,
      [DEFAULT_MATRIX_TITLE],
    );
    if (!rows.length) return;
    const settingId = rows[0].id;
    await queryRunner.query(
      `DELETE FROM risk_range_scales WHERE setting_id = ?`,
      [settingId],
    );
    await queryRunner.query(
      `DELETE FROM risk_setting_factor_scales WHERE risk_setting_id = ?`,
      [settingId],
    );
    await queryRunner.query(`DELETE FROM risk_settings WHERE id = ?`, [
      settingId,
    ]);
  }
}