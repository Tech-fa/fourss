import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExportService } from '../export/export.service';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { Hazard } from './entities/hazard.entity';
import { HazardFilterDto } from './dtos';
import {
  HAZARD_EXPORT_COLUMNS,
  type HazardExportRow,
} from './hazard-export.columns';

@Injectable()
export class HazardExportService {
  constructor(
    @InjectRepository(Hazard)
    private readonly hazardRepository: Repository<Hazard>,
    private readonly exportService: ExportService,
  ) {}

  private accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private userName(user?: { fname?: string; lname?: string } | null): string {
    if (!user) return '';
    return `${user.fname ?? ''} ${user.lname ?? ''}`.trim();
  }

  async loadExportRows(
    user: any,
    filter: HazardFilterDto,
  ): Promise<HazardExportRow[]> {
    const qb = this.hazardRepository
      .createQueryBuilder('h')
      .leftJoinAndSelect('h.hazardType', 'hazardType')
      .leftJoinAndSelect('h.assessmentLinks', 'assessmentLinks')
      .leftJoinAndSelect('assessmentLinks.riskAssessment', 'riskAssessment')
      .leftJoinAndSelect('h.createdBy', 'createdBy')
      .where('h.deleted = :deleted', { deleted: false })
      .andWhere('h.team_id IN (:...teamIds)', {
        teamIds: this.accessibleTeamIds(user),
      });
    if (filter.search) {
      qb.andWhere('h.name LIKE :search', { search: `%${filter.search}%` });
    }
    if (filter.teamId) {
      qb.andWhere('h.team_id = :teamId', { teamId: filter.teamId });
    }
    if (filter.hazardTypeId) {
      qb.andWhere('h.hazard_type_id = :hazardTypeId', {
        hazardTypeId: filter.hazardTypeId,
      });
    }
    qb.orderBy('h.name', 'ASC');
    const rows = await qb.getMany();
    return rows.map((h) => ({
      name: h.name,
      hazardTypeName: h.hazardType?.name ?? '',
      description: h.description ?? '',
      linkedAssessmentsCount: (h.assessmentLinks ?? []).filter(
        (link) => link.riskAssessment && !link.riskAssessment.deleted,
      ).length,
      createdByName: this.userName(h.createdBy),
      createdAt: h.createdAt,
    }));
  }

  async exportRegisterXlsx(
    user: any,
    filter: HazardFilterDto,
    locale: string,
  ): Promise<Buffer> {
    const rows = await this.loadExportRows(user, filter);
    return this.exportService.xlsx(HAZARD_EXPORT_COLUMNS, rows, {
      locale: resolveLocale(locale),
      sheetName: this.exportService.translateExports('sheet.hazards', locale),
    });
  }
}