import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { LEGAL_TOPIC_SEED_NAMES } from '../legal/legal-topics.seed';

export class LegalTopicsSeed1795000000011 implements MigrationInterface {
  name = 'LegalTopicsSeed1795000000011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const now = Date.now();
    for (let i = 0; i < LEGAL_TOPIC_SEED_NAMES.length; i++) {
      const name = LEGAL_TOPIC_SEED_NAMES[i];
      await queryRunner.query(
        `INSERT INTO \`legal_topics\` (\`id\`, \`name\`, \`sort_order\`, \`created_at\`, \`updated_at\`, \`deleted\`) VALUES (?, ?, ?, ?, ?, 0)`,
        [uuidv4(), name, i + 1, now, now],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const placeholders = LEGAL_TOPIC_SEED_NAMES.map(() => '?').join(', ');
    await queryRunner.query(
      `DELETE FROM \`legal_topics\` WHERE \`name\` IN (${placeholders})`,
      LEGAL_TOPIC_SEED_NAMES,
    );
  }
}