import { QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

export type HazardCategorySeedRow = {
  code: string;
  name: string;
  parentCode: string | null;
};

/** ISO 45001 6.1.2.1 categories (D2): 8 parents + 8 children. */
export const HAZARD_CATEGORY_SEED: HazardCategorySeedRow[] = [
  { code: 'physical', name: 'Physical', parentCode: null },
  { code: 'chemical', name: 'Chemical', parentCode: null },
  { code: 'biological', name: 'Biological', parentCode: null },
  { code: 'ergonomic', name: 'Ergonomic', parentCode: null },
  { code: 'psychosocial', name: 'Psychosocial', parentCode: null },
  {
    code: 'safety_mechanical',
    name: 'Safety and mechanical',
    parentCode: null,
  },
  { code: 'electrical', name: 'Electrical', parentCode: null },
  {
    code: 'environmental',
    name: 'Environmental (including climate-related)',
    parentCode: null,
  },
  { code: 'workload', name: 'Workload', parentCode: 'psychosocial' },
  { code: 'working_hours', name: 'Working hours', parentCode: 'psychosocial' },
  { code: 'harassment', name: 'Harassment', parentCode: 'psychosocial' },
  { code: 'violence', name: 'Violence', parentCode: 'psychosocial' },
  { code: 'isolation', name: 'Isolation', parentCode: 'psychosocial' },
  { code: 'heat', name: 'Heat', parentCode: 'environmental' },
  {
    code: 'extreme_weather',
    name: 'Extreme weather',
    parentCode: 'environmental',
  },
  { code: 'smoke', name: 'Smoke', parentCode: 'environmental' },
];

const SEED_CODES = HAZARD_CATEGORY_SEED.map((r) => r.code);

async function findByName(
  queryRunner: QueryRunner,
  name: string,
): Promise<{ id: string } | undefined> {
  const rows = await queryRunner.query(
    `SELECT \`id\` FROM \`hazard_types\` WHERE LOWER(\`name\`) = LOWER(?) LIMIT 1`,
    [name],
  );
  return rows[0] as { id: string } | undefined;
}

async function upsertRow(
  queryRunner: QueryRunner,
  row: HazardCategorySeedRow,
  parentId: string | null,
  now: number,
): Promise<string> {
  const existing = await findByName(queryRunner, row.name);
  if (existing) {
    await queryRunner.query(
      `UPDATE \`hazard_types\`
       SET \`code\` = ?, \`parent_id\` = ?, \`is_system\` = 1, \`deleted\` = 0, \`updated_at\` = ?
       WHERE \`id\` = ?`,
      [row.code, parentId, now, existing.id],
    );
    return existing.id;
  }
  const id = uuidv4();
  await queryRunner.query(
    `INSERT INTO \`hazard_types\`
     (\`id\`, \`name\`, \`code\`, \`parent_id\`, \`is_system\`, \`created_at\`, \`updated_at\`, \`deleted\`)
     VALUES (?, ?, ?, ?, 1, ?, ?, 0)`,
    [id, row.name, row.code, parentId, now, now],
  );
  return id;
}

/** Upsert seeded hazard types by case-insensitive name (including deleted rows). */
export async function applyHazardCategorySeed(
  queryRunner: QueryRunner,
): Promise<void> {
  const now = Date.now();
  const idByCode = new Map<string, string>();
  for (const row of HAZARD_CATEGORY_SEED.filter((r) => !r.parentCode)) {
    const id = await upsertRow(queryRunner, row, null, now);
    idByCode.set(row.code, id);
  }
  for (const row of HAZARD_CATEGORY_SEED.filter((r) => r.parentCode)) {
    const parentId = idByCode.get(row.parentCode!) ?? null;
    const id = await upsertRow(queryRunner, row, parentId, now);
    idByCode.set(row.code, id);
  }
}

/** D2 down: remove unused seeded types; clear seed metadata on the rest. */
export async function revertHazardCategorySeed(
  queryRunner: QueryRunner,
): Promise<void> {
  const placeholders = SEED_CODES.map(() => '?').join(',');
  await queryRunner.query(
    `DELETE FROM \`hazard_types\` ht
     WHERE ht.\`code\` IN (${placeholders})
     AND NOT EXISTS (
       SELECT 1 FROM \`hazards\` h WHERE h.\`hazard_type_id\` = ht.\`id\`
     )`,
    SEED_CODES,
  );
  await queryRunner.query(
    `UPDATE \`hazard_types\`
     SET \`code\` = NULL, \`parent_id\` = NULL, \`is_system\` = 0
     WHERE \`code\` IN (${placeholders})`,
    SEED_CODES,
  );
}