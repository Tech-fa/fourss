import { Injectable } from '@nestjs/common';
import { ExportService } from '../export/export.service';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import {
  CONTRACTOR_EXPORT_COLUMNS,
} from './contractors-export.columns';
import { ContractorsService } from './contractors.service';
import { ContractorListQueryDto } from './dtos';

@Injectable()
export class ContractorsExportService {
  constructor(
    private readonly contractorsService: ContractorsService,
    private readonly exportService: ExportService,
  ) {}

  async exportXlsx(
    filter: ContractorListQueryDto,
    locale: string,
  ): Promise<Buffer> {
    const rows = await this.contractorsService.loadExportRows(filter);
    return this.exportService.xlsx(CONTRACTOR_EXPORT_COLUMNS, rows, {
      locale: resolveLocale(locale),
      sheetName: this.exportService.translateExports(
        'sheet.contractors',
        locale,
      ),
    });
  }
}