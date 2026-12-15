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
import type { Request, Response } from 'express';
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
import { PaginationDto } from '../common/pagination';
import { UserRequest } from '../permissions/dto';
import { ohsMeetingsPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  AddExternalAttendeeDto,
  ApproveOhsMeetingMinutesDto,
  BulkInviteAttendeesDto,
  CatalogErrorResponseDto,
  CreateOhsMeetingDto,
  CreateOhsMeetingInputDto,
  OhsMeetingAnnualStatusQueryDto,
  OhsMeetingAnnualStatusResponseDto,
  OhsMeetingIdResponseDto,
  OhsMeetingListQueryDto,
  OhsMeetingListResponseDto,
  OhsMeetingResponseDto,
  OhsMeetingSignInDto,
  UpdateAttendeeDto,
  UpdateOhsMeetingAgendaDto,
  UpdateOhsMeetingDto,
  UpdateOhsMeetingInputDto,
} from './dtos';
import { OhsMeetingsService } from './ohs-meetings.service';

@ApiTags('OH&S meetings')
@ApiBearerAuth()
@Controller('ohs-meetings')
export class OhsMeetingsController {
  private readonly logger = new Logger(OhsMeetingsController.name);

  constructor(private readonly meetings: OhsMeetingsService) {}

  @Get()
  @ApiOperation({ summary: 'List annual OH&S meetings for accessible teams.' })
  @ApiOkResponse({ type: OhsMeetingListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['read'],
  })
  async findAll(
    @Query() pagination: PaginationDto,
    @Query() filter: OhsMeetingListQueryDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.findAll(req.user, pagination, filter),
      res,
      'OH&S meetings',
    );
  }

  @Get('annual-status')
  @ApiOperation({ summary: 'Yearly held-meeting status by site and warnings.' })
  @ApiOkResponse({ type: OhsMeetingAnnualStatusResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['read'],
  })
  async annualStatus(
    @Query() query: OhsMeetingAnnualStatusQueryDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.annualStatus(req.user, query.asOf ?? Date.now()),
      res,
      'OH&S meeting annual status',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one OH&S meeting with agenda, attendance and inputs.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['read'],
  })
  async findOne(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.meetings.findOne(id, req.user),
      res,
      'OH&S meeting',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Plan an annual OH&S meeting with default agenda.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['create'],
  })
  async create(@Body() dto: CreateOhsMeetingDto, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.meetings.create(dto, req.user),
      res,
      'OH&S meeting created',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a planned or held OH&S meeting.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateOhsMeetingDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.update(id, dto, req.user),
      res,
      'OH&S meeting updated',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete an OH&S meeting.' })
  @ApiOkResponse({ type: OhsMeetingIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.meetings.remove(id, req.user),
      res,
      'OH&S meeting deleted',
    );
  }

  @Put(':id/agenda')
  @ApiOperation({ summary: 'Replace the full agenda item list in order.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async replaceAgenda(
    @Param('id') id: string,
    @Body() dto: UpdateOhsMeetingAgendaDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.replaceAgenda(id, dto.items, req.user),
      res,
      'OH&S meeting agenda updated',
    );
  }

  @Post(':id/attendees/bulk-invite')
  @ApiOperation({ summary: 'Bulk invite employees by all users, site or teams.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async bulkInvite(
    @Param('id') id: string,
    @Body() dto: BulkInviteAttendeesDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.bulkInvite(id, dto, req.user),
      res,
      'OH&S meeting attendees invited',
    );
  }

  @Post(':id/attendees/external')
  @ApiOperation({ summary: 'Add an external attendee by name.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async addExternal(
    @Param('id') id: string,
    @Body() dto: AddExternalAttendeeDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.addExternalAttendee(id, dto, req.user),
      res,
      'External attendee added',
    );
  }

  @Put(':id/attendees/:attendeeId')
  @ApiOperation({ summary: 'Mark attendance for an invited attendee.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async updateAttendee(
    @Param('id') id: string,
    @Param('attendeeId') attendeeId: string,
    @Body() dto: UpdateAttendeeDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.updateAttendee(id, attendeeId, dto, req.user),
      res,
      'Attendee updated',
    );
  }

  @Post(':id/sign-in')
  @ApiOperation({ summary: 'Attendee self sign-in with signature.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['read'],
  })
  async signIn(
    @Param('id') id: string,
    @Body() dto: OhsMeetingSignInDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.signIn(
        id,
        dto,
        req.user,
        req.ip,
        req.headers['user-agent'],
      ),
      res,
      'Signed in to OH&S meeting',
    );
  }

  @Post(':id/inputs')
  @ApiOperation({ summary: 'Record worker input raised during the meeting.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async createInput(
    @Param('id') id: string,
    @Body() dto: CreateOhsMeetingInputDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.createInput(id, dto, req.user),
      res,
      'Worker input recorded',
    );
  }

  @Put(':id/inputs/:inputId')
  @ApiOperation({ summary: 'Add management response to a worker input.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async updateInput(
    @Param('id') id: string,
    @Param('inputId') inputId: string,
    @Body() dto: UpdateOhsMeetingInputDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.updateInput(id, inputId, dto, req.user),
      res,
      'Worker input updated',
    );
  }

  @Put(':id/held')
  @ApiOperation({ summary: 'Mark the meeting held when requirements are met.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['update'],
  })
  async markHeld(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.meetings.markHeld(id, req.user),
      res,
      'OH&S meeting marked held',
    );
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve minutes with senior management signature and issue PDF.' })
  @ApiOkResponse({ type: OhsMeetingResponseDto })
  @hasPermission({
    subject: ohsMeetingsPermission.subject,
    actions: ['approve'],
  })
  async approve(
    @Param('id') id: string,
    @Body() dto: ApproveOhsMeetingMinutesDto,
    @Req() req: Request & { user: UserRequest },
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.meetings.approveMinutes(
        id,
        dto,
        req.user,
        req.ip,
        req.headers['user-agent'],
      ),
      res,
      'OH&S meeting minutes approved',
    );
  }
}