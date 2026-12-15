import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  appendInboxRead,
  removeInboxRead,
  type RolePermissionRow,
} from '../migrations-data/inbox-permission.data';

export class InboxPermission1795000000010 implements MigrationInterface {
  name = 'InboxPermission1795000000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows: Array<{ id: number; permissions: string }> = await queryRunner.query(
      `SELECT id, permissions FROM roles WHERE deleted = 0`,
    );
    for (const row of rows) {
      const permissions = JSON.parse(row.permissions) as RolePermissionRow[];
      const next = appendInboxRead(permissions);
      if (next.length === permissions.length) continue;
      await queryRunner.query(`UPDATE roles SET permissions = ? WHERE id = ?`, [
        JSON.stringify(next),
        row.id,
      ]);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const rows: Array<{ id: number; permissions: string }> = await queryRunner.query(
      `SELECT id, permissions FROM roles WHERE deleted = 0`,
    );
    for (const row of rows) {
      const permissions = JSON.parse(row.permissions) as RolePermissionRow[];
      const next = removeInboxRead(permissions);
      if (next.length === permissions.length) continue;
      await queryRunner.query(`UPDATE roles SET permissions = ? WHERE id = ?`, [
        JSON.stringify(next),
        row.id,
      ]);
    }
  }
}