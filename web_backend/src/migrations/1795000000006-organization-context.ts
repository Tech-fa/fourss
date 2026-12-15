import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationContext1795000000006 implements MigrationInterface {
  name = 'OrganizationContext1795000000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
  const now = Date.now();
    await queryRunner.query(`
      CREATE TABLE \`organization_profile\` (
        \`id\` varchar(36) NOT NULL,
        \`legal_name\` varchar(255) NOT NULL DEFAULT '',
        \`operating_name\` varchar(255) NULL,
        \`wsib_firm_number\` varchar(12) NULL,
        \`wsib_rate_groups\` json NULL,
        \`effective_headcount\` int NULL,
        \`headcount_as_of\` bigint NULL,
        \`shifts\` json NULL,
        \`sector\` varchar(255) NULL,
        \`naics_code\` varchar(10) NULL,
        \`risk_complexity\` enum('high', 'medium', 'low') NULL,
        \`main_contact_user_id\` varchar(255) NULL,
        \`updated_by\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_org_profile_main_contact\` FOREIGN KEY (\`main_contact_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_org_profile_updated_by\` FOREIGN KEY (\`updated_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      INSERT INTO \`organization_profile\` (\`id\`, \`legal_name\`, \`created_at\`, \`updated_at\`)
      VALUES ('a0000000-0000-4000-8000-000000000001', '', ${now}, ${now})
    `);

    await queryRunner.query(`
      CREATE TABLE \`ohs_scopes\` (
        \`id\` varchar(36) NOT NULL,
        \`statement\` text NOT NULL,
        \`activities\` text NOT NULL,
        \`boundaries\` text NULL,
        \`exclusions\` json NULL,
        \`document_id\` varchar(255) NULL,
        \`updated_by\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_ohs_scope_document\` FOREIGN KEY (\`document_id\`) REFERENCES \`documents\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_ohs_scope_updated_by\` FOREIGN KEY (\`updated_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      INSERT INTO \`ohs_scopes\` (\`id\`, \`statement\`, \`activities\`, \`created_at\`, \`updated_at\`)
      VALUES ('b0000000-0000-4000-8000-000000000001', '', '', ${now}, ${now})
    `);

    await queryRunner.query(`
      CREATE TABLE \`ohs_scope_sites\` (
        \`scope_id\` varchar(36) NOT NULL,
        \`site_id\` varchar(36) NOT NULL,
        PRIMARY KEY (\`scope_id\`, \`site_id\`),
        UNIQUE INDEX \`UQ_ohs_scope_site\` (\`scope_id\`, \`site_id\`),
        CONSTRAINT \`FK_ohs_scope_sites_scope\` FOREIGN KEY (\`scope_id\`) REFERENCES \`ohs_scopes\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_ohs_scope_sites_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`context_issues\` (
        \`id\` varchar(36) NOT NULL,
        \`team_id\` int NOT NULL,
        \`kind\` enum('issue', 'climate_change_determination') NOT NULL,
        \`title\` varchar(255) NOT NULL,
        \`description\` text NOT NULL,
        \`issue_type\` enum('internal', 'external') NULL,
        \`category\` enum('political', 'economic', 'social', 'technological', 'legal', 'environmental', 'organizational', 'workforce', 'other') NULL,
        \`effect\` enum('risk', 'opportunity', 'both', 'neutral') NULL,
        \`climate_relevant\` tinyint NULL,
        \`owner_id\` varchar(255) NOT NULL,
        \`review_date\` bigint NOT NULL,
        \`status\` enum('active', 'archived') NOT NULL DEFAULT 'active',
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_context_issues_team\` (\`team_id\`),
        CONSTRAINT \`FK_context_issues_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_context_issues_owner\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_context_issues_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`interested_parties\` (
        \`id\` varchar(36) NOT NULL,
        \`team_id\` int NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`party_type\` enum('internal', 'external') NOT NULL,
        \`category\` enum('workers', 'worker_representatives', 'jhsc', 'management', 'contractors', 'suppliers', 'customers', 'regulators', 'insurers', 'unions', 'community', 'emergency_services', 'other') NOT NULL,
        \`needs_expectations\` text NOT NULL,
        \`legal_requirement\` enum('yes', 'no', 'could_become') NOT NULL,
        \`how_addressed\` text NULL,
        \`owner_id\` varchar(255) NOT NULL,
        \`review_date\` bigint NOT NULL,
        \`status\` enum('active', 'archived') NOT NULL DEFAULT 'active',
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_interested_parties_team\` (\`team_id\`),
        CONSTRAINT \`FK_interested_parties_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_interested_parties_owner\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_interested_parties_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      ALTER TABLE \`risk_assessments\` ADD \`issue_id\` varchar(36) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`risk_assessments\` ADD \`interested_party_id\` varchar(36) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_context_issue\` FOREIGN KEY (\`issue_id\`) REFERENCES \`context_issues\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_interested_party\` FOREIGN KEY (\`interested_party_id\`) REFERENCES \`interested_parties\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_interested_party\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_context_issue\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP COLUMN \`interested_party_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP COLUMN \`issue_id\``,
    );
    await queryRunner.query(`DROP TABLE \`interested_parties\``);
    await queryRunner.query(`DROP TABLE \`context_issues\``);
    await queryRunner.query(`DROP TABLE \`ohs_scope_sites\``);
    await queryRunner.query(`DROP TABLE \`ohs_scopes\``);
    await queryRunner.query(`DROP TABLE \`organization_profile\``);
  }
}