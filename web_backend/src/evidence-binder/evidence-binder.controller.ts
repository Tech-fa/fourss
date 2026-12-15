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
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import { hasPermission } from '../authentication/permission.decorator';
import { evidenceBinderPermission } from '../permissions/permissions';
import { UserRequest } from '../permissions/dto';
import { formatResponse } from '../util/helper-util';
import {
  DismissCandidateDto,
  EvidenceBinderClauseDetailDto,
  EvidenceBinderSettingsDto,
  EvidenceBinderSummaryDto,
  EvidenceBinderSummaryQueryDto,
  SetClauseOwnerDto,
  UpdateEvidenceBinderSettingsDto,
} from './dtos';
import { EvidenceBinderService } from './evidence-binder.service';

@ApiTags('Evidence Binder')
@ApiBearerAuth()
@Controller('evidence/binder')
export class EvidenceBinderController {
  private readonly logger = new Logger(EvidenceBinderController.name);

  constructor(private readonly binder: EvidenceBinderService) {}

  @Get()
  @ApiOperation({
    summary: 'List evidence binder summary rows for a standard version.',
  })
  @ApiOkResponse({ type: EvidenceBinderSummaryDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: evidenceBinderPermission.subject,
    actions: ['read'],
  })
  summary(
    @Query() query: EvidenceBinderSummaryQueryDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.binder.getSummary(req.user, query),
      res,
      'GET /evidence/binder',
    );
  }

  @Get('settings')
  @ApiOperation({ summary: 'Read evidence binder settings.' })
  @ApiOkResponse({ type: EvidenceBinderSettingsDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceBinderPermission.subject,
    actions: ['read'],
  })
  getSettings(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.binder.getSettings(),
      res,
      'GET /evidence/binder/settings',
    );
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update evidence binder stale-month setting.' })
  @ApiOkResponse({ type: EvidenceBinderSettingsDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceBinderPermission.subject,
    actions: ['update'],
  })
  updateSettings(
    @Body() dto: UpdateEvidenceBinderSettingsDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.binder.updateSettings(req.user, dto.staleMonths),
      res,
      'PUT /evidence/binder/settings',
    );
  }

  @Get('clauses/:clauseId')
  @ApiOperation({ summary: 'Read evidence binder detail for one clause.' })
  @ApiOkResponse({ type: EvidenceBinderClauseDetailDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: evidenceBinderPermission.subject,
    actions: ['read'],
  })
  clauseDetail(
    @Param('clauseId') clauseId: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.binder.getClauseDetail(req.user, clauseId),
      res,
      'GET /evidence/binder/clauses/:clauseId',
    );
  }

  @Put('clauses/:clauseId/owner')
  @ApiOperation({ summary: 'Set the owner for a clause.' })
  @ApiOkResponse({ schema: { example: { userId: 'u1', name: 'Pat Lee' } } })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceBinderPermission.subject,
    actions: ['update'],
  })
  setOwner(
    @Param('clauseId') clauseId: string,
    @Body() dto: SetClauseOwnerDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.binder.setOwner(req.user, clauseId, dto.userId),
      res,
      'PUT /evidence/binder/clauses/:clauseId/owner',
    );
  }

  @Post('clauses/:clauseId/candidates/:linkId/accept')
  @ApiOperation({
    summary: 'Accept crosswalk candidate evidence for this clause.',
  })
  @ApiOkResponse({ schema: { example: { ok: true } } })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: evidenceBinderPermission.subject,
    actions: ['update'],
  })
  acceptCandidate(
    @Param('clauseId') clauseId: string,
    @Param('linkId') linkId: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.binder.acceptCandidate(req.user, clauseId, linkId).then(() => ({
        ok: true,
      })),
      res,
      'POST /evidence/binder/clauses/:clauseId/candidates/:linkId/accept',
    );
  }

  @Post('clauses/:clauseId/candidates/:linkId/dismiss')
  @ApiOperation({ summary: 'Dismiss a crosswalk candidate for all users.' })
  @ApiOkResponse({ schema: { example: { ok: true } } })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: evidenceBinderPermission.subject,
    actions: ['update'],
  })
  dismissCandidate(
    @Param('clauseId') clauseId: string,
    @Param('linkId') linkId: string,
    @Body() dto: DismissCandidateDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.binder
        .dismissCandidate(req.user, clauseId, linkId, dto.note)
        .then(() => ({ ok: true })),
      res,
      'POST /evidence/binder/clauses/:clauseId/candidates/:linkId/dismiss',
    );
  }
}