import { MigrationInterface, QueryRunner } from 'typeorm';

export class InspectionTemplates1795400000000 implements MigrationInterface {
  name = 'InspectionTemplates1795400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`equipment_types\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`description\` text NULL,
        \`seed_key\` varchar(64) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_equipment_types_seed_key\` (\`seed_key\`),
        UNIQUE INDEX \`UQ_equipment_types_name_deleted\` (\`name\`, \`deleted\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`inspection_templates\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`description\` text NULL,
        \`kind\` enum('general','jhsc_monthly','equipment','ppe','emergency_equipment','other') NOT NULL DEFAULT 'general',
        \`is_starter\` tinyint NOT NULL DEFAULT 0,
        \`seed_key\` varchar(64) NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_inspection_templates_seed_key\` (\`seed_key\`),
        CONSTRAINT \`FK_inspection_templates_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`inspection_template_versions\` (
        \`id\` varchar(36) NOT NULL,
        \`template_id\` varchar(36) NOT NULL,
        \`version_number\` int NOT NULL,
        \`status\` enum('draft','published','retired') NOT NULL DEFAULT 'draft',
        \`change_note\` text NULL,
        \`published_at\` bigint NULL,
        \`published_by\` varchar(255) NULL,
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_inspection_template_versions_template_number\` (\`template_id\`, \`version_number\`),
        INDEX \`IDX_inspection_template_versions_template\` (\`template_id\`),
        CONSTRAINT \`FK_inspection_template_versions_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`inspection_templates\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_inspection_template_versions_published_by\` FOREIGN KEY (\`published_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_inspection_template_versions_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`inspection_template_sections\` (
        \`id\` varchar(36) NOT NULL,
        \`version_id\` varchar(36) NOT NULL,
        \`title\` varchar(255) NOT NULL,
        \`description\` text NULL,
        \`sort_order\` int NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_inspection_template_sections_version\` (\`version_id\`),
        CONSTRAINT \`FK_inspection_template_sections_version\` FOREIGN KEY (\`version_id\`) REFERENCES \`inspection_template_versions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`inspection_template_items\` (
        \`id\` varchar(36) NOT NULL,
        \`section_id\` varchar(36) NOT NULL,
        \`prompt\` text NOT NULL,
        \`guidance\` text NULL,
        \`answer_type\` enum('ok_deficient_na','number','text','photo','signature') NOT NULL DEFAULT 'ok_deficient_na',
        \`required\` tinyint NOT NULL DEFAULT 1,
        \`unit\` varchar(32) NULL,
        \`min_value\` decimal(12,3) NULL,
        \`max_value\` decimal(12,3) NULL,
        \`hazard_type_id\` varchar(36) NULL,
        \`legal_reference\` varchar(255) NULL,
        \`sort_order\` int NOT NULL DEFAULT 0,
        \`source_item_id\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_inspection_template_items_section\` (\`section_id\`),
        CONSTRAINT \`FK_inspection_template_items_section\` FOREIGN KEY (\`section_id\`) REFERENCES \`inspection_template_sections\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_inspection_template_items_hazard_type\` FOREIGN KEY (\`hazard_type_id\`) REFERENCES \`hazard_types\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`inspection_template_sites\` (
        \`id\` varchar(36) NOT NULL,
        \`template_id\` varchar(36) NOT NULL,
        \`site_id\` varchar(36) NOT NULL,
        \`site_area_id\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_inspection_template_sites_template\` (\`template_id\`),
        CONSTRAINT \`FK_inspection_template_sites_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`inspection_templates\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_inspection_template_sites_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_inspection_template_sites_area\` FOREIGN KEY (\`site_area_id\`) REFERENCES \`site_areas\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`inspection_template_equipment_types\` (
        \`id\` varchar(36) NOT NULL,
        \`template_id\` varchar(36) NOT NULL,
        \`equipment_type_id\` varchar(36) NOT NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_inspection_template_equipment_template\` (\`template_id\`),
        CONSTRAINT \`FK_inspection_template_equipment_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`inspection_templates\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_inspection_template_equipment_type\` FOREIGN KEY (\`equipment_type_id\`) REFERENCES \`equipment_types\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`inspection_template_clauses\` (
        \`id\` varchar(36) NOT NULL,
        \`template_id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_inspection_template_clauses_template\` (\`template_id\`),
        CONSTRAINT \`FK_inspection_template_clauses_template\` FOREIGN KEY (\`template_id\`) REFERENCES \`inspection_templates\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_inspection_template_clauses_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`inspection_template_clauses\``);
    await queryRunner.query(
      `DROP TABLE IF EXISTS \`inspection_template_equipment_types\``,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS \`inspection_template_sites\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`inspection_template_items\``);
    await queryRunner.query(
      `DROP TABLE IF EXISTS \`inspection_template_sections\``,
    );
    await queryRunner.query(
      `DROP TABLE IF EXISTS \`inspection_template_versions\``,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS \`inspection_templates\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`equipment_types\``);
  }
}