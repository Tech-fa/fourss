import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { ExportFormatQueryDto } from '../export/export-format-query.dto';
import {
  exportFilename,
  exportResponse,
} from '../export/export-response';
import { exportHttpError } from '../export/export.errors';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { PaginationDto } from '../common/pagination';
import {
  interestedPartiesPermission,
  issuesPermission,
} from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { ContextExportService } from './context-export.service';
import { ContextService } from './context.service';
import {
  ContextIssueFilterDto,
  CreateContextIssueDto,
  CreateInterestedPartyDto,
  InterestedPartyFilterDto,
  UpdateContextIssueDto,
  UpdateInterestedPartyDto,
} from './dtos';

@ApiTags('Context register')
@ApiBearerAuth()
@Controller('context')
export class ContextController {
  private readonly logger = new Logger(ContextController.name);

  constructor(
    private readonly contextService: ContextService,
    private readonly contextExportService: ContextExportService,
  ) {}

  @Get('issues/export')
  @ApiOperation({ summary: 'Export context issues register (XLSX)' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @hasPermission({
    subject: issuesPermission.subject,
    actions: ['read'],
  })
  async exportIssues(
    @Res() res: Response,
    @Req() req,
    @Query() filter: ContextIssueFilterDto,
    @Query() formatQuery: ExportFormatQueryDto,
  ) {
    if (formatQuery.format !== 'xlsx') {
      throw new BadRequestException(exportHttpError('EXPORT_003'));
    }
    const buffer = await this.contextExportService.exportIssuesXlsx(
      req.user,
      filter,
      resolveLocale(req.headers?.['x-locale']),
    );
    exportResponse(
      res,
      buffer,
      exportFilename('context-issues', 'xlsx'),
      'xlsx',
    );
  }

  @Get('issues')
  @ApiOperation({ summary: 'List context issues' })
  @hasPermission({
    subject: issuesPermission.subject,
    actions: ['read'],
  })
  async listIssues(
    @Res() res,
    @Req() req,
    @Query() pagination: PaginationDto,
    @Query() filter: ContextIssueFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.findIssues(req.user, pagination, filter),
      res,
      'Context issues fetched successfully',
    );
  }

  @Get('issues/:id')
  @ApiOperation({ summary: 'Get a context issue' })
  @hasPermission({
    subject: issuesPermission.subject,
    actions: ['read'],
  })
  async getIssue(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.contextService.findOneIssue(id, req.user),
      res,
      'Context issue fetched successfully',
    );
  }

  @Post('issues')
  @ApiOperation({ summary: 'Create a context issue' })
  @hasPermission({
    subject: issuesPermission.subject,
    actions: ['create'],
  })
  async createIssue(
    @Body() dto: CreateContextIssueDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.createIssue(dto, req.user),
      res,
      'Context issue created successfully',
    );
  }

  @Put('issues/:id')
  @ApiOperation({ summary: 'Update a context issue' })
  @hasPermission({
    subject: issuesPermission.subject,
    actions: ['update'],
  })
  async updateIssue(
    @Param('id') id: string,
    @Body() dto: UpdateContextIssueDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.updateIssue(id, dto, req.user),
      res,
      'Context issue updated successfully',
    );
  }

  @Delete('issues/:id')
  @ApiOperation({ summary: 'Delete a context issue' })
  @hasPermission({
    subject: issuesPermission.subject,
    actions: ['delete'],
  })
  async deleteIssue(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.contextService.deleteIssue(id, req.user),
      res,
      'Context issue deleted successfully',
    );
  }

  @Get('interested-parties/export')
  @ApiOperation({ summary: 'Export interested parties register (XLSX)' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @hasPermission({
    subject: interestedPartiesPermission.subject,
    actions: ['read'],
  })
  async exportInterestedParties(
    @Res() res: Response,
    @Req() req,
    @Query() filter: InterestedPartyFilterDto,
    @Query() formatQuery: ExportFormatQueryDto,
  ) {
    if (formatQuery.format !== 'xlsx') {
      throw new BadRequestException(exportHttpError('EXPORT_003'));
    }
    const buffer =
      await this.contextExportService.exportInterestedPartiesXlsx(
        req.user,
        filter,
        resolveLocale(req.headers?.['x-locale']),
      );
    exportResponse(
      res,
      buffer,
      exportFilename('interested-parties', 'xlsx'),
      'xlsx',
    );
  }

  @Get('interested-parties')
  @ApiOperation({ summary: 'List interested parties' })
  @hasPermission({
    subject: interestedPartiesPermission.subject,
    actions: ['read'],
  })
  async listInterestedParties(
    @Res() res,
    @Req() req,
    @Query() pagination: PaginationDto,
    @Query() filter: InterestedPartyFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.findInterestedParties(req.user, pagination, filter),
      res,
      'Interested parties fetched successfully',
    );
  }

  @Get('interested-parties/:id')
  @ApiOperation({ summary: 'Get an interested party' })
  @hasPermission({
    subject: interestedPartiesPermission.subject,
    actions: ['read'],
  })
  async getInterestedParty(
    @Param('id') id: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.findOneInterestedParty(id, req.user),
      res,
      'Interested party fetched successfully',
    );
  }

  @Post('interested-parties')
  @ApiOperation({ summary: 'Create an interested party' })
  @hasPermission({
    subject: interestedPartiesPermission.subject,
    actions: ['create'],
  })
  async createInterestedParty(
    @Body() dto: CreateInterestedPartyDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.createInterestedParty(dto, req.user),
      res,
      'Interested party created successfully',
    );
  }

  @Put('interested-parties/:id')
  @ApiOperation({ summary: 'Update an interested party' })
  @hasPermission({
    subject: interestedPartiesPermission.subject,
    actions: ['update'],
  })
  async updateInterestedParty(
    @Param('id') id: string,
    @Body() dto: UpdateInterestedPartyDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.updateInterestedParty(id, dto, req.user),
      res,
      'Interested party updated successfully',
    );
  }

  @Delete('interested-parties/:id')
  @ApiOperation({ summary: 'Delete an interested party' })
  @hasPermission({
    subject: interestedPartiesPermission.subject,
    actions: ['delete'],
  })
  async deleteInterestedParty(
    @Param('id') id: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.contextService.deleteInterestedParty(id, req.user),
      res,
      'Interested party deleted successfully',
    );
  }
}