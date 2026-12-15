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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiNotFoundResponse,
  ApiBadRequestResponse,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { hasPermission } from '../authentication/permission.decorator';
import {
  evidenceLinksPermission,
  evidenceRulesPermission,
} from '../permissions/permissions';
import { UserRequest } from '../permissions/dto';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import { formatResponse } from '../util/helper-util';
import {
  CreateEvidenceLinksDto,
  CreateEvidenceRuleDto,
  EvidenceLinkResponseDto,
  EvidenceLinksPageDto,
  EvidenceLinksQueryDto,
  EvidenceRecordTypeDto,
  EvidenceRuleResponseDto,
  PinEvidenceLinkDto,
  UpdateEvidenceLinkNoteDto,
  UpdateEvidenceRuleDto,
} from './dtos';
import { EvidenceLinkService } from './evidence-link.service';

@ApiTags('Evidence')
@ApiBearerAuth()
@Controller('evidence')
export class EvidenceController {
  private readonly logger = new Logger(EvidenceController.name);

  constructor(private readonly evidence: EvidenceLinkService) {}

  @Get('record-types')
  @ApiOperation({ summary: 'List registered evidence record types.' })
  @ApiOkResponse({ type: EvidenceRecordTypeDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceLinksPermission.subject,
    actions: ['read'],
  })
  listRecordTypes(@Res() res: Response) {
    return formatResponse(
      this.logger,
      Promise.resolve(this.evidence.listRecordTypes()),
      res,
      'GET /evidence/record-types',
    );
  }

  @Get('links')
  @ApiOperation({ summary: 'List evidence links for a record or clause.' })
  @ApiOkResponse({ type: EvidenceLinksPageDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: evidenceLinksPermission.subject,
    actions: ['read'],
  })
  listLinks(
    @Query() query: EvidenceLinksQueryDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence.listLinks(req.user, query),
      res,
      'GET /evidence/links',
    );
  }

  @Post('links')
  @ApiOperation({ summary: 'Link a record to one or more clauses.' })
  @ApiOkResponse({ type: EvidenceLinkResponseDto, isArray: true })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceLinksPermission.subject,
    actions: ['create'],
  })
  createLinks(
    @Body() dto: CreateEvidenceLinksDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence.createLinks(req.user, dto),
      res,
      'POST /evidence/links',
    );
  }

  @Put('links/:id')
  @ApiOperation({ summary: 'Update the note on an evidence link.' })
  @ApiOkResponse({ type: EvidenceLinkResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceLinksPermission.subject,
    actions: ['update'],
  })
  updateNote(
    @Param('id') id: string,
    @Body() dto: UpdateEvidenceLinkNoteDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence.updateNote(req.user, id, dto.note),
      res,
      'PUT /evidence/links/:id',
    );
  }

  @Put('links/:id/pin')
  @ApiOperation({ summary: 'Pin or unpin a document link to a version.' })
  @ApiOkResponse({ type: EvidenceLinkResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceLinksPermission.subject,
    actions: ['update'],
  })
  pin(
    @Param('id') id: string,
    @Body() dto: PinEvidenceLinkDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence.pin(req.user, id, dto),
      res,
      'PUT /evidence/links/:id/pin',
    );
  }

  @Delete('links/:id')
  @ApiOperation({ summary: 'Soft-delete an evidence link.' })
  @ApiOkResponse({ description: 'Deleted' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceLinksPermission.subject,
    actions: ['delete'],
  })
  deleteLink(
    @Param('id') id: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence.unlink(req.user, id).then(() => ({ ok: true })),
      res,
      'DELETE /evidence/links/:id',
    );
  }

  @Get('rules')
  @ApiOperation({ summary: 'List evidence mapping rules.' })
  @ApiOkResponse({ type: EvidenceRuleResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceRulesPermission.subject,
    actions: ['read'],
  })
  listRules(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.evidence.listRules(),
      res,
      'GET /evidence/rules',
    );
  }

  @Post('rules')
  @ApiOperation({ summary: 'Add an evidence mapping rule.' })
  @ApiOkResponse({ type: EvidenceRuleResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceRulesPermission.subject,
    actions: ['create'],
  })
  createRule(
    @Body() dto: CreateEvidenceRuleDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence.createRule(req.user, dto),
      res,
      'POST /evidence/rules',
    );
  }

  @Put('rules/:id')
  @ApiOperation({ summary: 'Enable or disable a mapping rule.' })
  @ApiOkResponse({ type: EvidenceRuleResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceRulesPermission.subject,
    actions: ['update'],
  })
  updateRule(
    @Param('id') id: string,
    @Body() dto: UpdateEvidenceRuleDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence.updateRule(id, dto),
      res,
      'PUT /evidence/rules/:id',
    );
  }

  @Delete('rules/:id')
  @ApiOperation({ summary: 'Soft-delete a mapping rule.' })
  @ApiOkResponse({ description: 'Deleted' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceRulesPermission.subject,
    actions: ['delete'],
  })
  deleteRule(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.evidence.deleteRule(id).then(() => ({ ok: true })),
      res,
      'DELETE /evidence/rules/:id',
    );
  }

  @Post('rules/:id/apply')
  @ApiOperation({ summary: 'Apply a rule to existing records (idempotent).' })
  @ApiOkResponse({ description: 'Number of new links created' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: evidenceRulesPermission.subject,
    actions: ['update'],
  })
  applyRule(
    @Param('id') id: string,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.evidence
        .applyRuleToExisting(id, req.user.id)
        .then((created) => ({ created })),
      res,
      'POST /evidence/rules/:id/apply',
    );
  }
}