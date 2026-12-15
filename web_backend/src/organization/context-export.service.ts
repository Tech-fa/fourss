import { Injectable } from '@nestjs/common';
import { ExportService } from '../export/export.service';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import {
  CONTEXT_ISSUE_EXPORT_COLUMNS,
  INTERESTED_PARTY_EXPORT_COLUMNS,
  type ContextIssueExportRow,
  type InterestedPartyExportRow,
} from './context-export.columns';
import { ContextService } from './context.service';
import { ContextIssueFilterDto, InterestedPartyFilterDto } from './dtos';
import { UserRequest } from '../permissions/dto';

@Injectable()
export class ContextExportService {
  constructor(
    private readonly contextService: ContextService,
    private readonly exportService: ExportService,
  ) {}

  async exportIssuesXlsx(
    user: UserRequest,
    filter: ContextIssueFilterDto,
    locale: string,
  ): Promise<Buffer> {
    const rows = await this.contextService.loadIssueExportRows(user, filter);
    return this.exportService.xlsx(CONTEXT_ISSUE_EXPORT_COLUMNS, rows, {
      locale: resolveLocale(locale),
      sheetName: this.exportService.translateExports(
        'sheet.contextIssues',
        locale,
      ),
    });
  }

  async exportInterestedPartiesXlsx(
    user: UserRequest,
    filter: InterestedPartyFilterDto,
    locale: string,
  ): Promise<Buffer> {
    const rows = await this.contextService.loadInterestedPartyExportRows(
      user,
      filter,
    );
    return this.exportService.xlsx(INTERESTED_PARTY_EXPORT_COLUMNS, rows, {
      locale: resolveLocale(locale),
      sheetName: this.exportService.translateExports(
        'sheet.interestedParties',
        locale,
      ),
    });
  }
}

export type { ContextIssueExportRow, InterestedPartyExportRow };