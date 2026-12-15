import { QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { InspectionItemAnswerType } from './entities/inspection-template-item.entity';
import { InspectionTemplateVersionStatus } from './entities/inspection-template-version.entity';
import {
  EQUIPMENT_TYPES_SEED,
  STARTER_TEMPLATES,
  StarterItemSeed,
} from './starter-templates.seed';

export type ClauseResolver = (ref: string) => Promise<string | null>;

export async function runInspectionStarterSeed(
  queryRunner: QueryRunner,
  resolveClauseId: ClauseResolver,
  seedUserId: string,
): Promise<void> {
  const now = Date.now();
  const equipmentIdByKey = new Map<string, string>();

  for (const row of EQUIPMENT_TYPES_SEED) {
    const existing = (await queryRunner.query(
      `SELECT id FROM equipment_types WHERE seed_key = ? AND deleted = 0 LIMIT 1`,
      [row.seedKey],
    )) as { id: string }[];
    if (existing[0]?.id) {
      equipmentIdByKey.set(row.seedKey, existing[0].id);
      continue;
    }
    const id = uuidv4();
    equipmentIdByKey.set(row.seedKey, id);
    await queryRunner.query(
      `INSERT INTO equipment_types (id, name, description, seed_key, created_at, updated_at, deleted)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [id, row.name, row.description, row.seedKey, now, now],
    );
  }

  for (const template of STARTER_TEMPLATES) {
    const existingTpl = (await queryRunner.query(
      `SELECT id FROM inspection_templates WHERE seed_key = ? AND deleted = 0 LIMIT 1`,
      [template.seedKey],
    )) as { id: string }[];
    if (existingTpl[0]?.id) {
      continue;
    }

    const templateId = uuidv4();
    const versionId = uuidv4();
    await queryRunner.query(
      `INSERT INTO inspection_templates
        (id, name, description, kind, is_starter, seed_key, created_by, created_at, updated_at, deleted)
       VALUES (?, ?, NULL, ?, 1, ?, ?, ?, ?, 0)`,
      [
        templateId,
        template.name,
        template.kind,
        template.seedKey,
        seedUserId,
        now,
        now,
      ],
    );
    await queryRunner.query(
      `INSERT INTO inspection_template_versions
        (id, template_id, version_number, status, change_note, published_at, published_by, created_by, created_at, updated_at)
       VALUES (?, ?, 1, ?, NULL, ?, ?, ?, ?, ?)`,
      [
        versionId,
        templateId,
        InspectionTemplateVersionStatus.PUBLISHED,
        now,
        seedUserId,
        seedUserId,
        now,
        now,
      ],
    );

    let sectionOrder = 0;
    for (const section of template.sections) {
      const sectionId = uuidv4();
      await queryRunner.query(
        `INSERT INTO inspection_template_sections
          (id, version_id, title, description, sort_order)
         VALUES (?, ?, ?, NULL, ?)`,
        [sectionId, versionId, section.title, sectionOrder],
      );
      sectionOrder++;
      let itemOrder = 0;
      for (const item of section.items) {
        await insertItem(queryRunner, sectionId, item, itemOrder);
        itemOrder++;
      }
    }

    for (const ref of template.clauseRefs ?? []) {
      const clauseId = await resolveClauseId(ref);
      if (!clauseId) {
        throw new Error(
          `runInspectionStarterSeed: clause ref ${ref} not found for template ${template.seedKey}`,
        );
      }
      await queryRunner.query(
        `INSERT INTO inspection_template_clauses (id, template_id, clause_id) VALUES (?, ?, ?)`,
        [uuidv4(), templateId, clauseId],
      );
    }

    for (const eqKey of template.equipmentTypeSeedKeys ?? []) {
      const equipmentTypeId = equipmentIdByKey.get(eqKey);
      if (!equipmentTypeId) {
        throw new Error(
          `runInspectionStarterSeed: equipment seed key ${eqKey} missing`,
        );
      }
      await queryRunner.query(
        `INSERT INTO inspection_template_equipment_types (id, template_id, equipment_type_id)
         VALUES (?, ?, ?)`,
        [uuidv4(), templateId, equipmentTypeId],
      );
    }
  }
}

async function insertItem(
  queryRunner: QueryRunner,
  sectionId: string,
  item: StarterItemSeed,
  sortOrder: number,
): Promise<void> {
  const answerType =
    item.answerType ?? InspectionItemAnswerType.OK_DEFICIENT_NA;
  await queryRunner.query(
    `INSERT INTO inspection_template_items
      (id, section_id, prompt, guidance, answer_type, required, unit, min_value, max_value,
       hazard_type_id, legal_reference, sort_order, source_item_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, NULL)`,
    [
      uuidv4(),
      sectionId,
      item.prompt,
      item.guidance,
      answerType,
      item.required === false ? 0 : 1,
      item.unit ?? null,
      item.minValue ?? null,
      item.maxValue ?? null,
      sortOrder,
    ],
  );
}

/** SQL resolver matching ClauseService.resolveRef(ref). */
export async function resolveClauseIdFromDb(
  queryRunner: QueryRunner,
  ref: string,
): Promise<string | null> {
  const parts = ref.split(':');
  if (parts.length !== 2) return null;
  const [standardKey, number] = parts;
  const versions = (await queryRunner.query(
    `SELECT sv.id FROM standard_versions sv
     INNER JOIN standards s ON s.id = sv.standard_id
     WHERE s.\`key\` = ? AND sv.status = 'current' AND sv.deleted = 0
     LIMIT 1`,
    [standardKey.trim()],
  )) as { id: string }[];
  const versionId = versions[0]?.id;
  if (!versionId) return null;
  const clauses = (await queryRunner.query(
    `SELECT id FROM clauses WHERE standard_version_id = ? AND number = ? AND deleted = 0 LIMIT 1`,
    [versionId, number.trim()],
  )) as { id: string }[];
  return clauses[0]?.id ?? null;
}