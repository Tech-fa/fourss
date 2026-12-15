import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { MigrationInterface, QueryRunner } from "typeorm";

type LegacyPayload = {
  entries: LegacyEntry[];
};

type LegacyEntry = {
  standard: {
    key: string;
    name: string;
    short_name: string;
    family: string;
    description: string;
  };
  version: {
    key: string;
    label: string;
    year: number;
    status: string;
  };
  clauses: {
    number: string;
    title: string;
    parentNumber: string | null;
    sortOrder: number;
    documentedInformation: {
      key: string;
      title: string;
      kind: string;
      description: string;
      sortOrder: number;
    }[];
  }[];
};

const VERSION_KEYS = [
  "iso-9001-2015",
  "iso-27001-2022",
  "iso-45001-2018",
  "iso-14001-2026",
];

export class ClauseModelLegacyData1795000000001 implements MigrationInterface {
  name = "ClauseModelLegacyData1795000000001";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const filePath = path.join(
      __dirname,
      "data/1795000000001-legacy-standards.json",
    );
    const payload = JSON.parse(
      fs.readFileSync(filePath, "utf8"),
    ) as LegacyPayload;
    const now = Date.now();

    for (const entry of payload.entries) {
      const standardName = entry.standard.name;
      let standardId: string | undefined;

      const existing = (await queryRunner.query(
        `SELECT id FROM standards WHERE LOWER(name) = LOWER(?) LIMIT 1`,
        [standardName],
      )) as { id: string }[];
      if (existing[0]?.id) {
        standardId = existing[0].id;
        await queryRunner.query(
          `UPDATE standards SET \`key\` = ?, short_name = ?, family = ?, description = ?, built_in = 1, created_at = COALESCE(created_at, ?), updated_at = ? WHERE id = ?`,
          [
            entry.standard.key,
            entry.standard.short_name,
            entry.standard.family,
            entry.standard.description,
            now,
            now,
            standardId,
          ],
        );
      } else {
        standardId = randomUUID();
        await queryRunner.query(
          `INSERT INTO standards (id, \`key\`, name, short_name, family, description, built_in, deleted, is_default, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, 0, 0, ?, ?)`,
          [
            standardId,
            entry.standard.key,
            standardName,
            entry.standard.short_name,
            entry.standard.family,
            entry.standard.description,
            now,
            now,
          ],
        );
      }

      const versionId = randomUUID();
      await queryRunner.query(
        `INSERT INTO standard_versions (id, standard_id, \`key\`, label, year, amendment, status, source_note, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?, 0)`,
        [
          versionId,
          standardId,
          entry.version.key,
          entry.version.label,
          entry.version.year,
          entry.version.status,
          now,
          now,
        ],
      );

      const clauseIds = new Map<string, string>();
      for (const clause of entry.clauses) {
        clauseIds.set(clause.number, randomUUID());
      }

      for (const clause of entry.clauses) {
        const clauseId = clauseIds.get(clause.number)!;
        const parentId = clause.parentNumber
          ? clauseIds.get(clause.parentNumber) ?? null
          : null;
        const computedDepth =
          clause.number.startsWith("A.") && clause.number.split(".").length === 2
            ? 1
            : clause.number.split(".").length - 1;
        await queryRunner.query(
          `INSERT INTO clauses (id, standard_version_id, parent_id, number, title, kind, sort_order, depth, guidance, licensed_text, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, 'clause', ?, ?, NULL, NULL, ?, ?, 0)`,
          [
            clauseId,
            versionId,
            parentId,
            clause.number,
            clause.title,
            clause.sortOrder,
            computedDepth,
            now,
            now,
          ],
        );

        for (const doc of clause.documentedInformation) {
          const docId = randomUUID();
          await queryRunner.query(
            `INSERT INTO clause_documented_information (id, clause_id, \`key\`, title, kind, description, sort_order, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
            [
              docId,
              clauseId,
              doc.key,
              doc.title,
              doc.kind,
              doc.description,
              doc.sortOrder,
              now,
              now,
            ],
          );
        }
      }

      await queryRunner.query(
        `UPDATE standard_implementations SET standard_version_id = ? WHERE standard_key = ?`,
        [versionId, entry.version.key],
      );

      await queryRunner.query(
        `UPDATE standard_implementation_documents sid
         INNER JOIN standard_implementations si ON si.id = sid.implementation_id
         INNER JOIN clause_documented_information cdi ON cdi.\`key\` = sid.document_key AND cdi.deleted = 0
         INNER JOIN clauses c ON c.id = cdi.clause_id AND c.standard_version_id = si.standard_version_id
         SET sid.documented_information_id = cdi.id
         WHERE si.standard_key = ? AND sid.custom = 0`,
        [entry.version.key],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE standard_implementation_documents SET documented_information_id = NULL`,
    );
    await queryRunner.query(
      `UPDATE standard_implementations SET standard_version_id = NULL`,
    );

    for (const versionKey of VERSION_KEYS) {
      const versions = (await queryRunner.query(
        `SELECT id, standard_id FROM standard_versions WHERE \`key\` = ?`,
        [versionKey],
      )) as { id: string; standard_id: string }[];
      for (const version of versions) {
        await queryRunner.query(`DELETE FROM clauses WHERE standard_version_id = ?`, [
          version.id,
        ]);
        await queryRunner.query(`DELETE FROM standard_versions WHERE id = ?`, [
          version.id,
        ]);
      }
    }

    await queryRunner.query(
      `UPDATE standards SET \`key\` = NULL, short_name = NULL, family = NULL, built_in = 0, created_at = NULL, updated_at = NULL WHERE built_in = 1`,
    );
  }
}