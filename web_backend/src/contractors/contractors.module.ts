import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module';
import { ExportModule } from '../export/export.module';
import { PermissionModule } from '../permissions/permission.module';
import { Site } from '../sites/entities/site.entity';
import { SitesModule } from '../sites/sites.module';
import { File } from '../common/file.entity';
import { ContractorsController } from './contractors.controller';
import { ContractorsExportService } from './contractors-export.service';
import { ContractorsService } from './contractors.service';
import { Contractor } from './entities/contractor.entity';
import { ContractorContact } from './entities/contractor-contact.entity';
import { ContractorSite } from './entities/contractor-site.entity';
import { ContractorEvidenceRegistration } from './registrations/contractor.evidence-registration';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Contractor,
      ContractorContact,
      ContractorSite,
      Site,
      File,
    ]),
    CommonModule,
    SitesModule,
    PermissionModule,
    ExportModule,
  ],
  controllers: [ContractorsController],
  providers: [
    ContractorsService,
    ContractorsExportService,
    ContractorEvidenceRegistration,
  ],
  exports: [ContractorsService],
})
export class ContractorsModule {}