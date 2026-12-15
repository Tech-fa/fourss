import * as fs from "fs";
import * as path from "path";
import { MigrationInterface, QueryRunner } from "typeorm";
import { ClauseTreeImporter } from "../standards/clause-tree-importer";
import { parseStandardImportFile } from "../standards/clause-tree.schema";

const LEGACY_ISO_45001_CLAUSE_NUMBERS = [
  "4.3",
  "5.2",
  "5.3",
  "6.1.1",
  "6.1.2.2",
  "6.1.3",
  "6.2",
  "7.2",
  "7.4",
  "8.1.1",
  "8.2",
  "9.1.1",
  "9.1.2",
  "9.2",
  "9.3",
  "10.2",
  "10.3",
];

function readSeed(name: string) {
  const filePath = path.join(
    __dirname,
    "..",
    "standards",
    "seed",
    name,
  );
  return parseStandardImportFile(
    JSON.parse(fs.readFileSync(filePath, "utf8")),
  );
}

export class SeedIso45001Cor20201795000000002 implements MigrationInterface {
  name = "SeedIso45001Cor20201795000000002";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const manager = queryRunner.manager;
    const importer = new ClauseTreeImporter(manager);
    const iso = readSeed("iso-45001-2018.tree.json");
    const cor = readSeed("cor-2020.tree.json");
    await importer.importParsed(iso);
    await importer.importParsed(cor);
    await queryRunner.query(
      `UPDATE standards SET built_in = 1, name = 'ISO 45001', updated_at = ? WHERE \`key\` = 'iso-45001'`,
      [Date.now()],
    );
    await queryRunner.query(
      `UPDATE standards SET built_in = 1, updated_at = ? WHERE \`key\` = 'cor'`,
      [Date.now()],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const isoVersions = (await queryRunner.query(
      `SELECT id FROM standard_versions WHERE \`key\` = 'iso-45001-2018' AND deleted = 0`,
    )) as { id: string }[];
    const isoVersionId = isoVersions[0]?.id;
    if (isoVersionId) {
      const placeholders = LEGACY_ISO_45001_CLAUSE_NUMBERS.map(() => "?").join(
        ", ",
      );
      await queryRunner.query(
        `DELETE FROM clause_scoring WHERE clause_id IN (
          SELECT id FROM clauses WHERE standard_version_id = ? AND number NOT IN (${placeholders})
        )`,
        [isoVersionId, ...LEGACY_ISO_45001_CLAUSE_NUMBERS],
      );
      await queryRunner.query(
        `DELETE FROM clause_documented_information WHERE clause_id IN (
          SELECT id FROM clauses WHERE standard_version_id = ? AND number NOT IN (${placeholders})
        )`,
        [isoVersionId, ...LEGACY_ISO_45001_CLAUSE_NUMBERS],
      );
      await queryRunner.query(
        `DELETE FROM clause_applicability WHERE clause_id IN (
          SELECT id FROM clauses WHERE standard_version_id = ? AND number NOT IN (${placeholders})
        )`,
        [isoVersionId, ...LEGACY_ISO_45001_CLAUSE_NUMBERS],
      );
      await queryRunner.query(
        `DELETE FROM clauses WHERE standard_version_id = ? AND number NOT IN (${placeholders})`,
        [isoVersionId, ...LEGACY_ISO_45001_CLAUSE_NUMBERS],
      );
      await queryRunner.query(
        `UPDATE clauses SET parent_id = NULL, depth = 0, guidance = NULL, updated_at = ? WHERE standard_version_id = ?`,
        [Date.now(), isoVersionId],
      );
      let order = 1;
      for (const number of LEGACY_ISO_45001_CLAUSE_NUMBERS) {
        await queryRunner.query(
          `UPDATE clauses SET sort_order = ?, updated_at = ? WHERE standard_version_id = ? AND number = ?`,
          [order, Date.now(), isoVersionId, number],
        );
        order += 1;
      }
      await queryRunner.query(
        `UPDATE standard_versions SET label = 'ISO 45001:2018', amendment = NULL, updated_at = ? WHERE id = ?`,
        [Date.now(), isoVersionId],
      );
      await queryRunner.query(
        `UPDATE standards SET name = 'ISO 45001:2018', updated_at = ? WHERE \`key\` = 'iso-45001'`,
        [Date.now()],
      );
    }

    const corVersions = (await queryRunner.query(
      `SELECT id, standard_id FROM standard_versions WHERE \`key\` = 'cor-2020' AND deleted = 0`,
    )) as { id: string; standard_id: string }[];
    for (const version of corVersions) {
      await queryRunner.query(
        `DELETE FROM clause_scoring WHERE clause_id IN (SELECT id FROM clauses WHERE standard_version_id = ?)`,
        [version.id],
      );
      await queryRunner.query(
        `DELETE FROM clause_applicability WHERE clause_id IN (SELECT id FROM clauses WHERE standard_version_id = ?)`,
        [version.id],
      );
      await queryRunner.query(`DELETE FROM clauses WHERE standard_version_id = ?`, [
        version.id,
      ]);
      await queryRunner.query(`DELETE FROM standard_versions WHERE id = ?`, [
        version.id,
      ]);
      await queryRunner.query(`DELETE FROM standards WHERE id = ?`, [
        version.standard_id,
      ]);
    }
  }
}