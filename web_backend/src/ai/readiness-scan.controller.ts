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
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import {
  aiSuggestionsPermission,
  gapAssessmentsPermission,
} from '../permissions/permissions';
import { UserRequest } from '../permissions/dto';
import { formatResponse } from '../util/helper-util';
import { AiFeature } from './ai-feature.decorator';
import { AiFeatureGuard } from './ai-feature.guard';
import { AiCallLogInterceptor } from './ai-call-log.interceptor';
import { AiFeatureKey } from './ai-features';
import { HumanDecision } from './human-decision.decorator';
import { HumanDecisionGuard } from './human-decision.guard';
import {
  CreateReadinessScanDto,
  GapFindingDecisionDto,
  PostReadinessFindingsDto,
  ReadinessScanContextDto,
  ReadinessScanDetailDto,
  ReadinessScanListQueryDto,
  ReadinessScanSummaryDto,
} from './readiness-scan.dtos';
import { ReadinessScanService } from './readiness-scan.service';

@ApiTags('AI')
@ApiBearerAuth()
@Controller('ai')
export class ReadinessScanController {
  private readonly logger = new Logger(ReadinessScanController.name);

  constructor(private readonly scans: ReadinessScanService) {}

  @Post('readiness-scans')
  @ApiOperation({ summary: 'Start an AI readiness scan against a gap template.' })
  @ApiOkResponse({ type: ReadinessScanSummaryDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['create'],
  })
  create(
    @Body() dto: CreateReadinessScanDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.scans.createScan(req.user, dto),
      res,
      'Readiness scan created successfully',
    );
  }

  @Get('readiness-scans')
  @ApiOperation({ summary: 'List AI readiness scans the user can read.' })
  @ApiOkResponse({ type: ReadinessScanSummaryDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['read'],
  })
  list(
    @Query() query: ReadinessScanListQueryDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.scans.listScans(req.user, query),
      res,
      'Readiness scans fetched successfully',
    );
  }

  @Get('readiness-scans/:id')
  @ApiOperation({ summary: 'Read an AI readiness scan and its findings.' })
  @ApiOkResponse({ type: ReadinessScanDetailDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['read'],
  })
  get(
    @Param('id') id: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.scans.getScan(req.user, id),
      res,
      'Readiness scan fetched successfully',
    );
  }

  @Get('readiness-scans/:id/context')
  @ApiOperation({
    summary: 'Gap items, readable sources, and scales for an AI readiness scan.',
  })
  @ApiOkResponse({ type: ReadinessScanContextDto })
  @ApiForbiddenResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @AiFeature(AiFeatureKey.READINESS_SCAN)
  @UseGuards(AiFeatureGuard)
  @UseInterceptors(AiCallLogInterceptor)
  @hasPermission({
    subject: aiSuggestionsPermission.subject,
    actions: ['read'],
  })
  context(
    @Param('id') id: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.scans.scanContext(req.user, id),
      res,
      'Readiness scan context fetched successfully',
    );
  }

  @Post('readiness-scans/:id/findings')
  @ApiOperation({ summary: 'Post AI gap findings for a readiness scan (batches of up to 100).' })
  @ApiOkResponse({ schema: { properties: { stored: { type: 'number' } } } })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiForbiddenResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @AiFeature(AiFeatureKey.READINESS_SCAN)
  @UseGuards(AiFeatureGuard)
  @UseInterceptors(AiCallLogInterceptor)
  @hasPermission({
    subject: aiSuggestionsPermission.subject,
    actions: ['create'],
  })
  postFindings(
    @Param('id') id: string,
    @Body() dto: PostReadinessFindingsDto,
    @Req()
    req: Request & {
      user: UserRequest;
      aiCallLog?: { model: string; id?: string };
    },
    @Res() res: Response,
  ) {
    const model = req.aiCallLog?.model ?? 'unreported';
    const callLogId = req.aiCallLog?.id ?? '';
    return formatResponse(
      this.logger,
      this.scans.postFindings(req.user, id, dto, model, callLogId),
      res,
      'Readiness findings stored successfully',
    );
  }

  @Post('readiness-scans/:id/complete')
  @ApiOperation({ summary: 'Mark a readiness scan ready for human review.' })
  @ApiOkResponse({ type: ReadinessScanSummaryDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiForbiddenResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @AiFeature(AiFeatureKey.READINESS_SCAN)
  @UseGuards(AiFeatureGuard)
  @UseInterceptors(AiCallLogInterceptor)
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['create'],
  })
  complete(
    @Param('id') id: string,
    @Req() req: Request & { user: UserRequest; aiCallLog?: { model: string } },
    @Res() res: Response,
  ) {
    const model = req.aiCallLog?.model ?? 'unreported';
    return formatResponse(
      this.logger,
      this.scans.completeScan(req.user, id, model),
      res,
      'Readiness scan marked ready for review',
    );
  }

  @Post('readiness-scans/:id/cancel')
  @ApiOperation({ summary: 'Cancel an AI readiness scan.' })
  @ApiOkResponse({ schema: { properties: { ok: { type: 'boolean' } } } })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['create'],
  })
  cancel(
    @Param('id') id: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.scans.cancelScan(req.user, id).then(() => ({ ok: true })),
      res,
      'Readiness scan cancelled',
    );
  }

  @Put('gap-findings/:id/decision')
  @ApiOperation({ summary: 'Accept or reject an AI gap finding into the assessment.' })
  @ApiOkResponse({ description: 'Updated finding' })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @HumanDecision()
  @UseGuards(HumanDecisionGuard)
  @hasPermission({
    subject: gapAssessmentsPermission.subject,
    actions: ['update'],
  })
  decide(
    @Param('id') id: string,
    @Body() dto: GapFindingDecisionDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.scans.decideFinding(req.user, id, dto),
      res,
      'Gap finding decision recorded',
    );
  }
}