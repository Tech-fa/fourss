import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExportModule } from '../export/export.module';
import { Site } from '../sites/entities/site.entity';
import { HoursWorked } from './entities/hours-worked.entity';
import { HoursWorkedController } from './hours-worked.controller';
import { HoursWorkedExportService } from './hours-worked-export.service';
import { HoursWorkedImportKind } from './hours-worked.import-kind';
import { HoursWorkedService } from './hours-worked.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([HoursWorked, Site]),
    ExportModule,
  ],
  controllers: [HoursWorkedController],
  providers: [
    HoursWorkedService,
    HoursWorkedExportService,
    HoursWorkedImportKind,
  ],
  exports: [HoursWorkedService, HoursWorkedImportKind],
})
export class HoursWorkedModule {}