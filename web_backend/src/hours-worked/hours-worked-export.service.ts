import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExportService } from '../export/export.service';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { HoursWorkedListQueryDto } from './dtos';
import { HoursWorked } from './entities/hours-worked.entity';
import {
  HOURS_WORKED_EXPORT_COLUMNS,
  type HoursWorkedExportRow,
} from './hours-worked-export.columns';
import { HoursWorkedService } from './hours-worked.service';
import { decimalToNumber } from './hours-value';

@Injectable()
export class HoursWorkedExportService {
  constructor(
    @InjectRepository(HoursWorked)
    private readonly hoursRepository: Repository<HoursWorked>,
    private readonly exportService: ExportService,
    private readonly hoursWorkedService: HoursWorkedService,
  ) {}

  async loadExportRows(
    query: HoursWorkedListQueryDto,
  ): Promise<HoursWorkedExportRow[]> {
    this.hoursWorkedService.assertPeriodRange(query.from, query.to);
    const qb = this.hoursRepository
      .createQueryBuilder('h')
      .leftJoinAndSelect('h.site', 'site')
      .where('h.deleted = :deleted', { deleted: false })
      .andWhere('h.period >= :from', { from: query.from })
      .andWhere('h.period <= :to', { to: query.to })
      .orderBy('site.name', 'ASC')
      .addOrderBy('h.period', 'ASC');
    if (query.siteId) {
      qb.andWhere('h.site_id = :siteId', { siteId: query.siteId });
    }
    const rows = await qb.getMany();
    return rows.map((row) => {
      const employeeHours = decimalToNumber(row.employeeHours);
      const contractorHours = decimalToNumber(row.contractorHours);
      return {
        siteName: row.site?.name ?? '',
        siteCode: row.site?.code ?? '',
        period: row.period,
        employeeHours,
        contractorHours,
        totalHours: Math.round((employeeHours + contractorHours) * 100) / 100,
        source: row.source,
        note: row.note ?? '',
      };
    });
  }

  async exportXlsx(
    query: HoursWorkedListQueryDto,
    locale: string,
  ): Promise<Buffer> {
    const rows = await this.loadExportRows(query);
    return this.exportService.xlsx(HOURS_WORKED_EXPORT_COLUMNS, rows, {
      locale: resolveLocale(locale),
      sheetName: this.exportService.translateExports(
        'sheet.hoursWorked',
        locale,
      ),
    });
  }
}