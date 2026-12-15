import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExportService } from '../export/export.service';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { getLocalStartOfDay } from '../util/helper-util';
import { ImmediateAction, ImmediateActionStatus } from '../common/immediate-action.entity';
import {
  NCCorrectiveAction,
  NCCorrectiveActionStatus,
} from './entities/nc-corrective-action.entity';
import {
  NonConformity,
  NCStatus,
  NCREPRESENTATIVETYPE,
} from './entities/non-conformity.entity';
import { nonConformityHttpError } from './non-conformity.errors';
import {
  NON_CONFORMITY_EXPORT_COLUMNS,
  type NonConformityExportRow,
} from './non-conformity-export.columns';
import {
  nonConformityReportTemplate,
  type NonConformityReportData,
} from './templates/non-conformity-report.template';
import { NonConformityService } from './non-conformity.service';
import { RootCauseAnalysis } from './entities/root-cause-analysis.entity';
import { RCACeCause } from './entities/rca-ce-cause.entity';
import { RCAMethod } from './entities/root-cause-analysis.entity';

@Injectable()
export class NonConformityExportService {
  constructor(
    @InjectRepository(NonConformity)
    private readonly nonConformityRepository: Repository<NonConformity>,
    @InjectRepository(ImmediateAction)
    private readonly immediateActionRepository: Repository<ImmediateAction>,
    @InjectRepository(NCCorrectiveAction)
    private readonly correctiveActionRepository: Repository<NCCorrectiveAction>,
    @InjectRepository(RootCauseAnalysis)
    private readonly rootCauseAnalysisRepository: Repository<RootCauseAnalysis>,
  private readonly nonConformityService: NonConformityService,
    private readonly exportService: ExportService,
  ) {}

  private accessibleTeamIds(user: { teamIds?: number[] }): number[] {
    return Array.isArray(user.teamIds) && user.teamIds.length > 0
      ? user.teamIds
      : [-1];
  }

  private displayStatus(nc: {
    status: NCStatus;
    dueDate: number;
  }): string {
    if (
      nc.status === NCStatus.OPEN &&
      nc.dueDate < getLocalStartOfDay(Date.now())
    ) {
      return 'OVERDUE';
    }
    return nc.status;
  }

  private userName(user?: { fname?: string; lname?: string } | null): string {
    if (!user) return '';
    return `${user.fname ?? ''} ${user.lname ?? ''}`.trim();
  }

  private representativeName(nc: NonConformity): string {
    if (nc.representativeType === NCREPRESENTATIVETYPE.INTERNAL) {
      return this.userName(nc.internalRepresentative);
    }
    const rep = nc.representative;
    if (!rep) return '';
    return `${rep.firstName ?? ''} ${rep.lastName ?? ''}`.trim();
  }

  async loadExportRows(user: any, filter: any): Promise<NonConformityExportRow[]> {
    const list = await this.nonConformityService.findAllNonConformities(
      user,
      filter,
    );
    if (!list?.length) {
      return [];
    }
    const ids = list.map((nc) => nc.id);
    const rows = await this.nonConformityRepository
      .createQueryBuilder('nc')
      .leftJoin('nc.team', 'team')
      .leftJoin('nc.nonConformityRiskLevel', 'nonConformityRiskLevel')
      .leftJoin('nc.nonConformityType', 'ncType')
      .leftJoin('nc.category', 'category')
      .leftJoin('nc.responsibleUser', 'responsibleUser')
      .leftJoin('nc.representative', 'representative')
      .leftJoin('nc.internalRepresentative', 'internalRepresentative')
      .select([
        'nc.id',
        'nc.name',
        'nc.problemStatement',
        'nc.status',
        'nc.dateReported',
        'nc.dueDate',
        'nc.needsInvestigation',
        'nc.createdAt',
        'team.name',
        'nonConformityRiskLevel.name',
        'ncType.name',
        'category.name',
        'responsibleUser.fname',
        'responsibleUser.lname',
        'representative.firstName',
        'representative.lastName',
        'internalRepresentative.fname',
        'internalRepresentative.lname',
        'nc.representativeType',
      ])
      .where('nc.id IN (:...ids)', { ids })
      .getMany();
    const order = new Map(ids.map((id, index) => [id, index]));
    rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

    const iaCounts = await this.countOpenImmediateActions(ids);
    const caCounts = await this.countOpenCorrectiveActions(ids);

    return rows.map((nc) => ({
      name: nc.name,
      problemStatement: nc.problemStatement ?? '',
      teamName: nc.team?.name ?? '',
      typeName: nc.nonConformityType?.name ?? '',
      categoryName: nc.category?.name ?? '',
      riskLevelName: nc.nonConformityRiskLevel?.name ?? '',
      status: this.displayStatus(nc),
      dateReported: nc.dateReported,
      dueDate: nc.dueDate,
      responsibleName: this.userName(nc.responsibleUser),
      representativeName: this.representativeName(nc),
      needsInvestigation: Boolean(nc.needsInvestigation),
      immediateActionsOpen: iaCounts.get(nc.id) ?? 0,
      correctiveActionsOpen: caCounts.get(nc.id) ?? 0,
      createdAt: nc.createdAt,
    }));
  }

  private async countOpenImmediateActions(
    ncIds: string[],
  ): Promise<Map<string, number>> {
    const raw = await this.immediateActionRepository
      .createQueryBuilder('ia')
      .select('ia.nc_id', 'ncId')
      .addSelect('COUNT(*)', 'cnt')
      .where('ia.nc_id IN (:...ncIds)', { ncIds })
      .andWhere('ia.status != :verified', {
        verified: ImmediateActionStatus.VERIFIED,
      })
      .groupBy('ia.nc_id')
      .getRawMany();
    return new Map(raw.map((r) => [String(r.ncId), Number(r.cnt)]));
  }

  private async countOpenCorrectiveActions(
    ncIds: string[],
  ): Promise<Map<string, number>> {
    const raw = await this.correctiveActionRepository
      .createQueryBuilder('ca')
      .select('ca.non_conformity_id', 'ncId')
      .addSelect('COUNT(*)', 'cnt')
      .where('ca.non_conformity_id IN (:...ncIds)', { ncIds })
      .andWhere('ca.deleted = :deleted', { deleted: false })
      .andWhere('ca.status = :open', { open: NCCorrectiveActionStatus.OPEN })
      .groupBy('ca.non_conformity_id')
      .getRawMany();
    return new Map(raw.map((r) => [String(r.ncId), Number(r.cnt)]));
  }

  async exportRegisterXlsx(
    user: any,
    filter: any,
    locale: string,
  ): Promise<Buffer> {
    const rows = await this.loadExportRows(user, filter);
    return this.exportService.xlsx(NON_CONFORMITY_EXPORT_COLUMNS, rows, {
      locale: resolveLocale(locale),
      sheetName: this.exportService.translateExports(
        'sheet.nonConformities',
        locale,
      ),
    });
  }

  async buildReportData(ncId: string, user: any): Promise<NonConformityReportData> {
    let nc: Awaited<ReturnType<NonConformityService['findOneNonConformity']>>;
    try {
      nc = await this.nonConformityService.findOneNonConformity(ncId, user);
    } catch {
      throw new NotFoundException(nonConformityHttpError('NON_CONFORMITY_036'));
    }

    const rootCauseAnalyses = await this.rootCauseAnalysisRepository.find({
      where: { ncId, deleted: false },
      relations: ['rcaFiveWhySteps', 'rcaCeCategories', 'rcaCeCategories.causes'],
    });
    const investigationSummary =
      rootCauseAnalyses[0]?.description?.trim() ??
      rootCauseAnalyses[0]?.problemStatement?.trim() ??
      '';

    const rootCauses: string[] = [];
    for (const rca of rootCauseAnalyses) {
      if (rca.method === RCAMethod.FIVE_WHYS && rca.rcaFiveWhySteps?.length) {
        for (const step of rca.rcaFiveWhySteps) {
          if (step.becauseAnswer?.trim()) {
            rootCauses.push(step.becauseAnswer.trim());
          }
        }
      }
      if (rca.rcaCeCategories?.length) {
        for (const cat of rca.rcaCeCategories) {
          for (const cause of cat.rcaCeCauses ?? []) {
            if ((cause as RCACeCause).text?.trim()) {
              rootCauses.push((cause as RCACeCause).text.trim());
            }
          }
        }
      }
    }

    const immediateActions = await this.immediateActionRepository.find({
      where: {
        nc: { id: ncId },
      },
      relations: ['assignedTo'],
    });

    const locale = resolveLocale(user?.locale);
    const ctx = this.exportService.buildPdfContext(locale);

    return {
      problemStatement: nc.problemStatement ?? '',
      investigationSummary,
      rootCauses,
      immediateActions: immediateActions.map((ia) => ({
        description: ia.description ?? '',
        owner: this.userName(ia.assignedTo),
        dueDate: ia.dueDate ?? null,
        status: ctx.t(`enums.immediateActionStatus.${ia.status}`),
        statusEnumPrefix: 'enums.immediateActionStatus',
      })),
      correctiveActions: ((nc as { correctiveActions?: NCCorrectiveAction[] }).correctiveActions ?? [])
        .filter((ca) => !ca.deleted)
        .map((ca) => ({
          description: ca.title || ca.description || '',
          owner: this.userName((ca as NCCorrectiveAction).assignedTo),
          dueDate: ca.dueDate ?? null,
          status: ctx.t(`enums.correctiveActionStatus.${ca.status}`),
          statusEnumPrefix: 'enums.correctiveActionStatus',
        })),
    };
  }

  async exportReportPdf(
    ncId: string,
    user: any,
    locale: string,
    generatedBy: string,
  ): Promise<Buffer> {
    const data = await this.buildReportData(ncId, user);
    return this.exportService.pdf(nonConformityReportTemplate, data, {
      locale: resolveLocale(locale),
      generatedBy,
      tableRowCount: nonConformityReportTemplate.tableRowCount?.(data) ?? 0,
    });
  }
}