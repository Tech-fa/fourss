import {
  Body,
  Controller,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { hasPermission } from '../authentication/permission.decorator';
import {
  aiCallLogsPermission,
  aiSettingsPermission,
  aiSuggestionsPermission,
} from '../permissions/permissions';
import { UserRequest } from '../permissions/dto';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import { formatResponse } from '../util/helper-util';
import { AiFeature } from './ai-feature.decorator';
import { AiFeatureGuard } from './ai-feature.guard';
import { AiCallLogInterceptor } from './ai-call-log.interceptor';
import { HumanDecision } from './human-decision.decorator';
import { HumanDecisionGuard } from './human-decision.guard';
import { AiFeatureKey } from './ai-features';
import {
  AiCallLogsQueryDto,
  ClauseSuggestionDecisionDto,
  CreateClauseSuggestionsDto,
  UpdateAiSettingsDto,
} from './dtos';
import {
  AiCallLogsPageDto,
  AiSettingsResponseDto,
  AiStatusResponseDto,
  ClauseSuggestionResponseDto,
  RecordContextResponseDto,
  ReindexPdfsResponseDto,
} from './ai.responses';
import { AiService } from './ai.service';

@ApiTags('AI')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  private readonly logger = new Logger(AiController.name);

  constructor(private readonly ai: AiService) {}

  @Get('status')
  @ApiOperation({ summary: 'AI feature switches for the signed-in user.' })
  @ApiOkResponse({ type: AiStatusResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  status(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.ai.status(),
      res,
      'AI status fetched successfully',
    );
  }

  @Get('settings')
  @ApiOperation({ summary: 'Read installation AI settings.' })
  @ApiOkResponse({ type: AiSettingsResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({ subject: aiSettingsPermission.subject, actions: ['read'] })
  getSettings(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.ai.getSettings(),
      res,
      'AI settings fetched successfully',
    );
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update installation AI settings.' })
  @ApiOkResponse({ type: AiSettingsResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({ subject: aiSettingsPermission.subject, actions: ['update'] })
  updateSettings(
    @Body() dto: UpdateAiSettingsDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.ai.updateSettings(req.user, dto),
      res,
      'AI settings updated successfully',
    );
  }

  @Get('call-logs')
  @ApiOperation({ summary: 'List AI call log entries (append-only).' })
  @ApiOkResponse({ type: AiCallLogsPageDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({ subject: aiCallLogsPermission.subject, actions: ['read'] })
  listCallLogs(@Query() query: AiCallLogsQueryDto, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.ai.listCallLogs(query),
      res,
      'AI call logs fetched successfully',
    );
  }

  @Get('records/:recordType/:recordId/context')
  @ApiOperation({
    summary: 'Record text, attachments, and clause candidates for AI suggestions.',
  })
  @ApiOkResponse({ type: RecordContextResponseDto })
  @ApiForbiddenResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @AiFeature([
    AiFeatureKey.CLAUSE_SUGGESTIONS,
    AiFeatureKey.READINESS_SCAN,
  ])
  @UseGuards(AiFeatureGuard)
  @UseInterceptors(AiCallLogInterceptor)
  @hasPermission({
    subject: aiSuggestionsPermission.subject,
    actions: ['read'],
  })
  recordContext(
    @Param('recordType') recordType: string,
    @Param('recordId') recordId: string,
    @Req() req: Request & { user: UserRequest; aiRecord?: { type: string; id: string } },
    @Res() res: Response,
  ) {
    req.aiRecord = { type: recordType, id: recordId };
    return formatResponse(
      this.logger,
      this.ai.recordContext(req.user, recordType, recordId),
      res,
      'Record context fetched successfully',
    );
  }

  @Post('clause-suggestions')
  @ApiOperation({ summary: 'Store pending AI clause suggestions for a record.' })
  @ApiOkResponse({ type: ClauseSuggestionResponseDto, isArray: true })
  @ApiForbiddenResponse({ type: CatalogErrorResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @AiFeature(AiFeatureKey.CLAUSE_SUGGESTIONS)
  @UseGuards(AiFeatureGuard)
  @UseInterceptors(AiCallLogInterceptor)
  @hasPermission({
    subject: aiSuggestionsPermission.subject,
    actions: ['create'],
  })
  createSuggestions(
    @Body() dto: CreateClauseSuggestionsDto,
    @Req()
    req: Request & {
      user: UserRequest;
      aiCallLog?: { model: string; id?: string };
      aiRecord?: { type: string; id: string };
    },
    @Res() res: Response,
  ) {
    req.aiRecord = { type: dto.recordType, id: dto.recordId };
    const model = req.aiCallLog?.model ?? 'unreported';
    const callLogId = req.aiCallLog?.id ?? '';
    return formatResponse(
      this.logger,
      this.ai.createClauseSuggestions(req.user, dto, model, callLogId),
      res,
      'Clause suggestions stored successfully',
    );
  }

  @Get('clause-suggestions')
  @ApiOperation({ summary: 'List AI clause suggestions for one record.' })
  @ApiOkResponse({ type: ClauseSuggestionResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: aiSuggestionsPermission.subject,
    actions: ['read'],
  })
  listSuggestions(
    @Query('recordType') recordType: string,
    @Query('recordId') recordId: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.ai.listClauseSuggestions(req.user, recordType, recordId),
      res,
      'Clause suggestions fetched successfully',
    );
  }

  @Put('clause-suggestions/:id/decision')
  @ApiOperation({ summary: 'Accept or reject one pending clause suggestion.' })
  @ApiOkResponse({ type: ClauseSuggestionResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @HumanDecision()
  @UseGuards(HumanDecisionGuard)
  @hasPermission({
    subject: aiSuggestionsPermission.subject,
    actions: ['update'],
  })
  decide(
    @Param('id') id: string,
    @Body() dto: ClauseSuggestionDecisionDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.ai.decideSuggestion(req.user, id, dto),
      res,
      'Clause suggestion decision saved',
    );
  }

  @Post('document-index/reindex-pdfs')
  @ApiOperation({
    summary: 'Queue PDF re-index jobs for sources missing page offsets.',
  })
  @ApiOkResponse({ type: ReindexPdfsResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({ subject: aiSettingsPermission.subject, actions: ['update'] })
  reindexPdfs(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.ai.reindexPdfs(),
      res,
      'PDF re-index jobs queued',
    );
  }
}