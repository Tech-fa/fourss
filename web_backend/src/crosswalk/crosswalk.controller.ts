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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { uploadLimits } from '../common/upload-limits';
import { ExportFormatQueryDto } from '../export/export-format-query.dto';
import { exportFilename, exportResponse } from '../export/export-response';
import { exportHttpError } from '../export/export.errors';
import { standardCrosswalksPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { CrosswalkService } from './crosswalk.service';
import { CorEquivalencyService } from './cor-equivalency.service';
import { TransitionService } from './transition.service';
import {
  BulkRemapResultDto,
  CorEquivalencyDocumentResponseDto,
  CorEquivalencyOverviewDto,
  CreateCorEquivalencyDocumentDto,
  CreateCrosswalkDto,
  CreateTransitionDto,
  CrosswalkImportBodyDto,
  CrosswalkImportResultDto,
  CrosswalkQueryDto,
  CrosswalkResponseDto,
  DismissTransitionItemDto,
  RemapTransitionItemDto,
  TransitionReportDto,
  TransitionResponseDto,
  TransitionVersionQueryDto,
  UpdateCorEquivalencyDocumentDto,
  UpdateCrosswalkDto,
} from './dtos';

@ApiTags('Standards crosswalks')
@ApiBearerAuth()
@Controller('standards')
export class CrosswalkController {
  private readonly logger = new Logger(CrosswalkController.name);

  constructor(
    private readonly crosswalkService: CrosswalkService,
    private readonly transitionService: TransitionService,
    private readonly corEquivalencyService: CorEquivalencyService,
  ) {}

  @Get('crosswalks')
  @ApiOperation({ summary: 'List crosswalks between two standard versions.' })
  @ApiOkResponse({ type: CrosswalkResponseDto, isArray: true })
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['read'],
  })
  async listCrosswalks(@Res() res, @Query() query: CrosswalkQueryDto) {
    const rows = await this.crosswalkService.listForVersions(
      query.sourceVersionId,
      query.targetVersionId,
    );
    return formatResponse(this.logger, Promise.resolve(rows), res, "crosswalk");
  }

  @Post('crosswalks')
  @ApiOperation({ summary: 'Create a clause crosswalk between two versions.' })
  @ApiOkResponse({ type: CrosswalkResponseDto })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['create'],
  })
  async createCrosswalk(@Res() res, @Req() req, @Body() body: CreateCrosswalkDto) {
    const row = await this.crosswalkService.create(body, req.user);
    return formatResponse(this.logger, Promise.resolve(row), res, "crosswalk");
  }

  @Put('crosswalks/:id')
  @ApiOperation({ summary: 'Update a clause crosswalk relation or note.' })
  @ApiOkResponse({ type: CrosswalkResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['update'],
  })
  async updateCrosswalk(
    @Res() res,
    @Param('id') id: string,
    @Body() body: UpdateCrosswalkDto,
  ) {
    const row = await this.crosswalkService.update(id, body);
    return formatResponse(this.logger, Promise.resolve(row), res, "crosswalk");
  }

  @Delete('crosswalks/:id')
  @ApiOperation({ summary: 'Delete a clause crosswalk.' })
  @ApiOkResponse()
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['delete'],
  })
  async deleteCrosswalk(@Res() res, @Param('id') id: string) {
    await this.crosswalkService.remove(id);
    return formatResponse(this.logger, Promise.resolve({ deleted: true }), res, "crosswalk");
  }

  @Post('crosswalks/import')
  @ApiOperation({
    summary: 'Import clause crosswalks from a CSV for a version pair.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'sourceVersionId', 'targetVersionId'],
      properties: {
        file: { type: 'string', format: 'binary' },
        sourceVersionId: { type: 'string', format: 'uuid' },
        targetVersionId: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiOkResponse({ type: CrosswalkImportResultDto })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @UseInterceptors(FileInterceptor('file', { limits: uploadLimits() }))
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['create'],
  })
  async importCrosswalks(
    @Res() res,
    @Req() req,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: CrosswalkImportBodyDto,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Upload a CSV file.');
    }
    const result = await this.crosswalkService.importCsv(
      file.buffer,
      body.sourceVersionId,
      body.targetVersionId,
      req.user,
    );
    return formatResponse(this.logger, Promise.resolve(result), res, "crosswalk");
  }

  @Get('versions/:toVersionId/transition')
  @ApiOperation({
    summary: 'Compare two versions of one standard for a transition report.',
  })
  @ApiOkResponse({ type: TransitionReportDto })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['read'],
  })
  async transitionReport(
    @Res() res,
    @Param('toVersionId') toVersionId: string,
    @Query() query: TransitionVersionQueryDto,
  ) {
    const report = await this.transitionService.buildReport(
      query.fromVersionId,
      toVersionId,
    );
    return formatResponse(this.logger, Promise.resolve(report), res, "crosswalk");
  }

  @Get('versions/:toVersionId/transition/export')
  @ApiOperation({ summary: 'Export the version transition report to Excel.' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['read'],
  })
  async transitionExport(
    @Res() res: Response,
    @Req() req,
    @Param('toVersionId') toVersionId: string,
    @Query() query: TransitionVersionQueryDto,
    @Query() formatQuery: ExportFormatQueryDto,
  ) {
    if (formatQuery.format !== 'xlsx') {
      throw new BadRequestException(exportHttpError('EXPORT_003'));
    }
    const report = await this.transitionService.buildReport(
      query.fromVersionId,
      toVersionId,
    );
    const buffer = await this.transitionService.exportReportXlsx(
      report,
      resolveLocale(req.headers?.['x-locale']),
    );
    exportResponse(
      res,
      buffer,
      exportFilename('standard-transition', 'xlsx'),
      'xlsx',
    );
  }

  @Post('transitions')
  @ApiOperation({
    summary: 'Create a transition plan to remap clause references.',
  })
  @ApiOkResponse({ type: TransitionResponseDto })
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['create'],
  })
  async createTransition(
    @Res() res,
    @Req() req,
    @Body() body: CreateTransitionDto,
  ) {
    const plan = await this.transitionService.createPlan(body, req.user);
    return formatResponse(this.logger, Promise.resolve(plan), res, "crosswalk");
  }

  @Get('transitions/:id')
  @ApiOperation({ summary: 'Load a standard version transition plan.' })
  @ApiOkResponse({ type: TransitionResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['read'],
  })
  async getTransition(@Res() res, @Param('id') id: string) {
    const plan = await this.transitionService.getTransition(id);
    return formatResponse(this.logger, Promise.resolve(plan), res, "crosswalk");
  }

  @Post('transitions/:id/items/:itemId/remap')
  @ApiOperation({ summary: 'Remap references for one transition plan item.' })
  @ApiOkResponse({ type: TransitionResponseDto })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['update'],
  })
  async remapItem(
    @Res() res,
    @Req() req,
    @Param('id') transitionId: string,
    @Param('itemId') itemId: string,
    @Body() body: RemapTransitionItemDto,
  ) {
    const item = await this.transitionService.remapItem(
      transitionId,
      itemId,
      body.newClauseId,
      req.user,
    );
    return formatResponse(this.logger, Promise.resolve(item), res, "crosswalk");
  }

  @Post('transitions/:id/items/:itemId/dismiss')
  @ApiOperation({ summary: 'Dismiss a transition plan item with a note.' })
  @ApiOkResponse({ type: TransitionResponseDto })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['update'],
  })
  async dismissItem(
    @Res() res,
    @Req() req,
    @Param('id') transitionId: string,
    @Param('itemId') itemId: string,
    @Body() body: DismissTransitionItemDto,
  ) {
    const item = await this.transitionService.dismissItem(
      transitionId,
      itemId,
      body.note,
      req.user,
    );
    return formatResponse(this.logger, Promise.resolve(item), res, "crosswalk");
  }

  @Post('transitions/:id/bulk-remap')
  @ApiOperation({
    summary: 'Bulk remap renumbered transition items to their suggested clauses.',
  })
  @ApiOkResponse({ type: BulkRemapResultDto })
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['update'],
  })
  async bulkRemap(@Res() res, @Req() req, @Param('id') transitionId: string) {
    const result = await this.transitionService.bulkRemap(
      transitionId,
      req.user,
    );
    return formatResponse(this.logger, Promise.resolve(result), res, "crosswalk");
  }

  @Get('cor-equivalency')
  @ApiOperation({
    summary: 'Show COR ISO 45001 equivalency document checklist status.',
  })
  @ApiOkResponse({ type: CorEquivalencyOverviewDto })
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['read'],
  })
  async corEquivalency(@Res() res) {
    const overview = await this.corEquivalencyService.overview();
    return formatResponse(this.logger, Promise.resolve(overview), res, "crosswalk");
  }

  @Post('cor-equivalency/documents')
  @ApiOperation({ summary: 'Record a COR equivalency document.' })
  @ApiOkResponse({ type: CorEquivalencyDocumentResponseDto })
  @ApiBadRequestResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['create'],
  })
  async createCorDocument(
    @Res() res,
    @Req() req,
    @Body() body: CreateCorEquivalencyDocumentDto,
  ) {
    const doc = await this.corEquivalencyService.create(body, req.user);
    return formatResponse(this.logger, Promise.resolve(doc), res, "crosswalk");
  }

  @Put('cor-equivalency/documents/:id')
  @ApiOperation({ summary: 'Update a COR equivalency document.' })
  @ApiOkResponse({ type: CorEquivalencyDocumentResponseDto })
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['update'],
  })
  async updateCorDocument(
    @Res() res,
    @Param('id') id: string,
    @Body() body: UpdateCorEquivalencyDocumentDto,
  ) {
    const doc = await this.corEquivalencyService.update(id, body);
    return formatResponse(this.logger, Promise.resolve(doc), res, "crosswalk");
  }

  @Delete('cor-equivalency/documents/:id')
  @ApiOperation({ summary: 'Remove a COR equivalency document record.' })
  @ApiOkResponse()
  @ApiNotFoundResponse()
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: standardCrosswalksPermission.subject,
    actions: ['delete'],
  })
  async deleteCorDocument(@Res() res, @Param('id') id: string) {
    await this.corEquivalencyService.remove(id);
    return formatResponse(this.logger, Promise.resolve({ deleted: true }), res, "crosswalk");
  }
}