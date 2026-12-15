import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { gapTemplatesPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CreateGapQuestionDto,
  CreateGapScaleDto,
  CreateGapTemplateDto,
  GapQuestionResponseDto,
  GapScaleResponseDto,
  GapTemplateResponseDto,
  GapTemplateStatusDto,
  UpdateGapQuestionDto,
  UpdateGapScaleDto,
  UpdateGapTemplateDto,
} from './dtos';
import { GapTemplateService } from './gap-template.service';

@ApiTags('Gap assessments')
@ApiBearerAuth()
@Controller('gap-assessments')
export class GapTemplateController {
  private readonly logger = new Logger(GapTemplateController.name);

  constructor(private readonly templateService: GapTemplateService) {}

  @Get('scales')
  @ApiOperation({ summary: 'List gap scoring scales.' })
  @ApiOkResponse({ type: [GapScaleResponseDto] })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['read'],
  })
  async listScales(@Res() res) {
    return formatResponse(
      this.logger,
      this.templateService.listScales(),
      res,
      'Gap scales fetched successfully',
    );
  }

  @Post('scales')
  @ApiOperation({ summary: 'Create a custom gap scoring scale.' })
  @ApiOkResponse({ type: GapScaleResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['create'],
  })
  async createScale(
    @Res() res,
    @Body() dto: CreateGapScaleDto,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.createScale(dto, req.user),
      res,
      'Gap scale created successfully',
    );
  }

  @Get('scales/:id')
  @ApiOperation({ summary: 'Get one gap scoring scale.' })
  @ApiOkResponse({ type: GapScaleResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['read'],
  })
  async getScale(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.templateService.getScale(id),
      res,
      'Gap scale fetched successfully',
    );
  }

  @Put('scales/:id')
  @ApiOperation({ summary: 'Update a custom gap scoring scale.' })
  @ApiOkResponse({ type: GapScaleResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['update'],
  })
  async updateScale(
    @Res() res,
    @Param('id') id: string,
    @Body() dto: UpdateGapScaleDto,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.updateScale(id, dto),
      res,
      'Gap scale updated successfully',
    );
  }

  @Delete('scales/:id')
  @ApiOperation({ summary: 'Delete a custom gap scoring scale.' })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['delete'],
  })
  async deleteScale(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.templateService.deleteScale(id).then(() => ({ ok: true })),
      res,
      'Gap scale deleted successfully',
    );
  }

  @Get('templates')
  @ApiOperation({ summary: 'List gap assessment templates.' })
  @ApiOkResponse({ type: [GapTemplateResponseDto] })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['read'],
  })
  async listTemplates(@Res() res) {
    return formatResponse(
      this.logger,
      this.templateService.listTemplates(),
      res,
      'Gap templates fetched successfully',
    );
  }

  @Post('templates')
  @ApiOperation({ summary: 'Create a gap assessment template.' })
  @ApiOkResponse({ type: GapTemplateResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['create'],
  })
  async createTemplate(
    @Res() res,
    @Body() dto: CreateGapTemplateDto,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.createTemplate(dto, req.user),
      res,
      'Gap template created successfully',
    );
  }

  @Post('templates/:id/copy')
  @ApiOperation({ summary: 'Copy a gap assessment template.' })
  @ApiOkResponse({ type: GapTemplateResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['create'],
  })
  async copyTemplate(
    @Res() res,
    @Param('id') id: string,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.copyTemplate(id, req.user),
      res,
      'Gap template copied successfully',
    );
  }

  @Put('templates/:id/status')
  @ApiOperation({ summary: 'Change gap template publication status.' })
  @ApiOkResponse({ type: GapTemplateResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['update'],
  })
  async setStatus(
    @Res() res,
    @Param('id') id: string,
    @Body() dto: GapTemplateStatusDto,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.setTemplateStatus(id, dto.status),
      res,
      'Gap template status updated successfully',
    );
  }

  @Get('templates/:id')
  @ApiOperation({ summary: 'Get one gap assessment template.' })
  @ApiOkResponse({ type: GapTemplateResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['read'],
  })
  async getTemplate(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.templateService.getTemplate(id),
      res,
      'Gap template fetched successfully',
    );
  }

  @Put('templates/:id')
  @ApiOperation({ summary: 'Update a gap assessment template.' })
  @ApiOkResponse({ type: GapTemplateResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['update'],
  })
  async updateTemplate(
    @Res() res,
    @Param('id') id: string,
    @Body() dto: UpdateGapTemplateDto,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.updateTemplate(id, dto),
      res,
      'Gap template updated successfully',
    );
  }

  @Delete('templates/:id')
  @ApiOperation({ summary: 'Delete a gap assessment template.' })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['delete'],
  })
  async deleteTemplate(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.templateService.deleteTemplate(id).then(() => ({ ok: true })),
      res,
      'Gap template deleted successfully',
    );
  }

  @Get('templates/:templateId/questions')
  @ApiOperation({ summary: 'List questions on a gap template.' })
  @ApiOkResponse({ type: [GapQuestionResponseDto] })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['read'],
  })
  async listQuestions(@Res() res, @Param('templateId') templateId: string) {
    return formatResponse(
      this.logger,
      this.templateService.listQuestions(templateId),
      res,
      'Gap template questions fetched successfully',
    );
  }

  @Post('templates/:templateId/questions')
  @ApiOperation({ summary: 'Add a question to a gap template.' })
  @ApiOkResponse({ type: GapQuestionResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['create'],
  })
  async createQuestion(
    @Res() res,
    @Param('templateId') templateId: string,
    @Body() dto: CreateGapQuestionDto,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.createQuestion(templateId, dto),
      res,
      'Gap template question created successfully',
    );
  }

  @Put('templates/:templateId/questions/:questionId')
  @ApiOperation({ summary: 'Update a gap template question.' })
  @ApiOkResponse({ type: GapQuestionResponseDto })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['update'],
  })
  async updateQuestion(
    @Res() res,
    @Param('templateId') templateId: string,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateGapQuestionDto,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.updateQuestion(templateId, questionId, dto),
      res,
      'Gap template question updated successfully',
    );
  }

  @Delete('templates/:templateId/questions/:questionId')
  @ApiOperation({ summary: 'Delete a gap template question.' })
  @hasPermission({
    subject: gapTemplatesPermission.subject,
    actions: ['delete'],
  })
  async deleteQuestion(
    @Res() res,
    @Param('templateId') templateId: string,
    @Param('questionId') questionId: string,
  ) {
    return formatResponse(
      this.logger,
      this.templateService.deleteQuestion(templateId, questionId).then(() => ({
        ok: true,
      })),
      res,
      'Gap template question deleted successfully',
    );
  }
}