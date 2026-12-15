import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { UnauthorizedResponseDto } from '../authentication/auth.dto';
import { formatResponse } from '../util/helper-util';
import { inspectionTemplatesPermission } from '../permissions/permissions';
import {
  CatalogErrorResponseDto,
  CreateInspectionTemplateDto,
  InspectionTemplateDetailDto,
  InspectionTemplateListItemDto,
  InspectionTemplateListQueryDto,
  InspectionVersionDetailDto,
  OkResponseDto,
  PublishDraftDto,
  UpdateDraftContentDto,
  UpdateInspectionTemplateDto,
  UpdateTemplateLinksDto,
} from './dtos';
import { InspectionTemplateService } from './inspection-template.service';

@ApiTags('Inspection templates')
@ApiBearerAuth()
@Controller('inspections/templates')
export class InspectionTemplateController {
  private readonly logger = new Logger(InspectionTemplateController.name);

  constructor(private readonly templates: InspectionTemplateService) {}

  @Get()
  @ApiOperation({
    summary: 'List inspection templates with search and filters.',
  })
  @ApiOkResponse({ type: InspectionTemplateListItemDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['read'],
  })
  async list(
    @Query() query: InspectionTemplateListQueryDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.list(req.user, query),
      res,
      'Inspection templates',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create an inspection template with draft v1.' })
  @ApiOkResponse({ type: InspectionTemplateDetailDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['create'],
  })
  async create(
    @Body() dto: CreateInspectionTemplateDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.create(dto, req.user),
      res,
      'Inspection template created',
    );
  }

  @Post(':id/copy')
  @ApiOperation({
    summary: 'Copy a template as a new template with published v1.',
  })
  @ApiOkResponse({ type: InspectionTemplateDetailDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['create'],
  })
  async copy(
    @Param('id') id: string,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.copyTemplate(id, req.user),
      res,
      'Inspection template copied',
    );
  }

  @Post(':id/draft')
  @ApiOperation({ summary: 'Start a draft from the published version.' })
  @ApiOkResponse({ type: InspectionVersionDetailDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['update'],
  })
  async startDraft(
    @Param('id') id: string,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.startDraft(id, req.user),
      res,
      'Draft started',
    );
  }

  @Put(':id/draft')
  @ApiOperation({
    summary: 'Replace draft sections and items in one request.',
  })
  @ApiOkResponse({ type: InspectionVersionDetailDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['update'],
  })
  async updateDraft(
    @Param('id') id: string,
    @Body() dto: UpdateDraftContentDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.updateDraftContent(id, dto),
      res,
      'Draft updated',
    );
  }

  @Post(':id/draft/publish')
  @ApiOperation({ summary: 'Publish the draft and retire the previous version.' })
  @ApiOkResponse({ type: InspectionTemplateDetailDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['publish'],
  })
  async publish(
    @Param('id') id: string,
    @Body() dto: PublishDraftDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.publishDraft(id, dto, req.user),
      res,
      'Draft published',
    );
  }

  @Post(':id/retire')
  @ApiOperation({ summary: 'Retire the published version without replacement.' })
  @ApiOkResponse({ type: InspectionTemplateDetailDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['publish'],
  })
  async retire(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.templates.retirePublished(id),
      res,
      'Published version retired',
    );
  }

  @Put(':id/links')
  @ApiOperation({
    summary: 'Update site, equipment type and clause links on a template.',
  })
  @ApiOkResponse({ type: InspectionTemplateDetailDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['update'],
  })
  async updateLinks(
    @Param('id') id: string,
    @Body() dto: UpdateTemplateLinksDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.updateLinks(id, dto),
      res,
      'Template links updated',
    );
  }

  @Get(':id/versions/:versionNumber')
  @ApiOperation({ summary: 'Get one template version read-only.' })
  @ApiOkResponse({ type: InspectionVersionDetailDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['read'],
  })
  async getVersion(
    @Param('id') id: string,
    @Param('versionNumber', ParseIntPipe) versionNumber: number,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.getVersion(id, versionNumber),
      res,
      'Template version',
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get template detail with draft and published snapshots.',
  })
  @ApiOkResponse({ type: InspectionTemplateDetailDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['read'],
  })
  async detail(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.templates.getDetail(id),
      res,
      'Inspection template',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update template header fields.' })
  @ApiOkResponse({ type: InspectionTemplateDetailDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['update'],
  })
  async updateHeader(
    @Param('id') id: string,
    @Body() dto: UpdateInspectionTemplateDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.updateHeader(id, dto),
      res,
      'Inspection template updated',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete an inspection template.' })
  @ApiOkResponse({ type: OkResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: inspectionTemplatesPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.templates.deleteTemplate(id).then(() => ({ ok: true })),
      res,
      'Inspection template deleted',
    );
  }
}