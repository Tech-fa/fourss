import { randomUUID } from 'crypto';
import { MigrationInterface, QueryRunner } from 'typeorm';

type ImplRow = {
  documented_information_id: string | null;
  linked_document_id: string | null;
  linked_document_ids: string | null;
};

export class EvidenceLinksFromImplementations1795000000005
  implements MigrationInterface
{
  name = 'EvidenceLinksFromImplementations1795000000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows = (await queryRunner.query(
      `SELECT documented_information_id, linked_document_id, linked_document_ids
       FROM standard_implementation_documents
       WHERE documented_information_id IS NOT NULL
         AND (linked_document_id IS NOT NULL OR linked_document_ids IS NOT NULL)`,
    )) as ImplRow[];
    const now = Date.now();
    const seen = new Set<string>();

    for (const row of rows) {
      const clauseRows = (await queryRunner.query(
        `SELECT clause_id FROM clause_documented_information WHERE id = ? LIMIT 1`,
        [row.documented_information_id],
      )) as { clause_id: string }[];
      const clauseId = clauseRows[0]?.clause_id;
      if (!clauseId) {
        continue;
      }
      const docIds = new Set<string>();
      if (row.linked_document_id) {
        docIds.add(row.linked_document_id);
      }
      if (row.linked_document_ids) {
        try {
          const parsed = JSON.parse(row.linked_document_ids) as unknown;
          if (Array.isArray(parsed)) {
            for (const id of parsed) {
              if (typeof id === 'string' && id.trim()) {
                docIds.add(id.trim());
              }
            }
          }
        } catch {
          // ignore malformed JSON
        }
      }
      for (const documentId of docIds) {
        const key = `${clauseId}:${documentId}`;
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        await queryRunner.query(
          `INSERT INTO clause_evidence_links
            (id, clause_id, record_type, record_id, record_version_id, source, rule_id, note, created_by, created_at, updated_at, deleted)
           VALUES (?, ?, 'document', ?, NULL, 'manual', NULL, ?, NULL, ?, ?, 0)`,
          [
            randomUUID(),
            clauseId,
            documentId,
            'Migrated from standard implementation',
            now,
            now,
          ],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM clause_evidence_links
       WHERE source = 'manual' AND note = 'Migrated from standard implementation'`,
    );
  }
}