import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionModule } from '../permissions/permission.module';
import { QueueModule } from '../queue/queue.module';
import { ImportBatch } from './import-batch.entity';
import { ImportKindRegistry } from './import-kind.registry';
import { CsvImportService } from './csv-import.service';
import { ImportsController } from './imports.controller';
import { SitesImportKind } from './kinds/sites.kind';
import { SiteAreasImportKind } from './kinds/site-areas.kind';
import { JobRolesImportKind } from './kinds/job-roles.kind';
import { PeopleImportKind } from './kinds/people.kind';
import { HoursWorkedModule } from '../hours-worked/hours-worked.module';
import { HoursWorkedImportKind } from '../hours-worked/hours-worked.import-kind';

@Module({
  imports: [
    TypeOrmModule.forFeature([ImportBatch]),
    PermissionModule,
    QueueModule,
    HoursWorkedModule,
  ],
  controllers: [ImportsController],
  providers: [
    ImportKindRegistry,
    CsvImportService,
    SitesImportKind,
    SiteAreasImportKind,
    JobRolesImportKind,
    PeopleImportKind,
    HoursWorkedImportKind,
  ],
  exports: [ImportKindRegistry, CsvImportService],
})
export class ImportsModule implements OnModuleInit {
  constructor(
    private readonly registry: ImportKindRegistry,
    private readonly sitesKind: SitesImportKind,
    private readonly siteAreasKind: SiteAreasImportKind,
    private readonly jobRolesKind: JobRolesImportKind,
    private readonly peopleKind: PeopleImportKind,
    private readonly hoursWorkedKind: HoursWorkedImportKind,
  ) {}

  onModuleInit() {
    this.registry.register(this.sitesKind.buildDef());
    this.registry.register(this.siteAreasKind.buildDef());
    this.registry.register(this.jobRolesKind.buildDef());
    this.registry.register(this.peopleKind.buildDef());
    this.registry.register(this.hoursWorkedKind.buildDef());
  }
}