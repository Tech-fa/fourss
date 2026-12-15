import {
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
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { uploadLimits } from '../common/upload-limits';
import { gapAssessmentsPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CreateGapAssessmentDto,
  CreateGapItemEvidenceDto,
  GapAssessmentFilterDto,
  GapAssessmentResponseDto,
  GapItemFilterDto,
  GapItemResponseDto,
  UpdateGapAssessmentDto,
  UpdateGapItemDto,
  UpdateGapItemIntervieweesDto,
} from './dtos';
import { GapService } from './gap.service';

@ApiTags('Gap assessments')
@ApiBearerAuth()
@Controller('gap-assessments')
export class GapController {
  private readonly logger = new Logger(GapController.name);

  constructor(private readonly gapService: GapService) {}

  @Get()
  @ApiOperation({ summary: 'List gap assessments for the signed-in user’s teams.' })
  @ApiOkResponse({ type: GapAssessmentResponseDto, isArray: true })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['read'],
  })
  async list(@Res() res, @Req() req, @Query() query: GapAssessmentFilterDto) {
    return formatResponse(
      this.logger,
      this.gapService.listAssessments(req.user, query),
      res,
      'Gap assessments fetched successfully',
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Start a gap assessment from a published template.',
  })
  @ApiOkResponse({ type: GapAssessmentResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['create'],
  })
  async create(
    @Res() res,
    @Req() req,
    @Body() dto: CreateGapAssessmentDto,
  ) {
    return formatResponse(
      this.logger,
      this.gapService.createAssessment(req.user, dto),
      res,
      'Gap assessment created successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one gap assessment.' })
  @ApiOkResponse({ type: GapAssessmentResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['read'],
  })
  async getOne(@Res() res, @Req() req, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.gapService.getAssessment(req.user, id),
      res,
      'Gap assessment fetched successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a gap assessment header.' })
  @ApiOkResponse({ type: GapAssessmentResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['update'],
  })
  async update(
    @Res() res,
    @Req() req,
    @Param('id') id: string,
    @Body() dto: UpdateGapAssessmentDto,
  ) {
    return formatResponse(
      this.logger,
      this.gapService.updateAssessment(req.user, id, dto),
      res,
      'Gap assessment updated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a draft gap assessment.' })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['delete'],
  })
  async remove(@Res() res, @Req() req, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.gapService.deleteAssessment(req.user, id).then(() => ({ ok: true })),
      res,
      'Gap assessment deleted successfully',
    );
  }

  @Put(':id/complete')
  @ApiOperation({ summary: 'Complete a gap assessment when every item is scored.' })
  @ApiOkResponse({ type: GapAssessmentResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['update'],
  })
  async complete(@Res() res, @Req() req, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.gapService.completeAssessment(req.user, id),
      res,
      'Gap assessment completed successfully',
    );
  }

  @Get(':id/items')
  @ApiOperation({ summary: 'List gap items for an assessment.' })
  @ApiOkResponse({ type: GapItemResponseDto, isArray: true })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['read'],
  })
  async listItems(
    @Res() res,
    @Req() req,
    @Param('id') id: string,
    @Query() query: GapItemFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.gapService.listItems(req.user, id, query),
      res,
      'Gap items fetched successfully',
    );
  }

  @Put('items/:itemId')
  @ApiOperation({ summary: 'Score and record gap details on one item.' })
  @ApiOkResponse({ type: GapItemResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['update'],
  })
  async updateItem(
    @Res() res,
    @Req() req,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateGapItemDto,
  ) {
    return formatResponse(
      this.logger,
      this.gapService.updateItem(req.user, itemId, dto),
      res,
      'Gap item updated successfully',
    );
  }

  @Post('items/:itemId/evidence')
  @ApiOperation({
    summary: 'Add evidence to a gap item as a record link or file upload.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: CreateGapItemEvidenceDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['update'],
  })
  @UseInterceptors(FileInterceptor('file', { limits: uploadLimits() }))
  async addEvidence(
    @Res() res,
    @Req() req,
    @Param('itemId') itemId: string,
    @Body() dto: CreateGapItemEvidenceDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return formatResponse(
      this.logger,
      this.gapService
        .addEvidence(req.user, itemId, dto, file)
        .then(() => ({ ok: true })),
      res,
      'Gap item evidence added successfully',
    );
  }

  @Delete('item-evidence/:id')
  @ApiOperation({ summary: 'Remove evidence from a gap item.' })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['update'],
  })
  async deleteEvidence(
    @Res() res,
    @Req() req,
    @Param('id') id: string,
  ) {
    return formatResponse(
      this.logger,
      this.gapService.deleteEvidence(req.user, id).then(() => ({ ok: true })),
      res,
      'Gap item evidence removed successfully',
    );
  }

  @Put('items/:itemId/interviewees')
  @ApiOperation({ summary: 'Replace people interviewed by role on a gap item.' })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['update'],
  })
  async setInterviewees(
    @Res() res,
    @Req() req,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateGapItemIntervieweesDto,
  ) {
    return formatResponse(
      this.logger,
      this.gapService
        .setInterviewees(req.user, itemId, dto)
        .then(() => ({ ok: true })),
      res,
      'Gap item interviewees saved successfully',
    );
  }
}