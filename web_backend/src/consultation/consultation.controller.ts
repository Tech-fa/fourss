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
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { hasPermission } from '../authentication/permission.decorator';
import { consultationRecordsPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { ConsultationService } from './consultation.service';
import {
  ConsultationRecordResponseDto,
  ConsultationTypeResponseDto,
  CreateConsultationRecordDto,
  ParticipationReportResponseDto,
  UpdateConsultationRecordDto,
} from './dtos';

@ApiTags('Consultation')
@ApiBearerAuth()
@Controller('consultation')
export class ConsultationController {
  private readonly logger = new Logger(ConsultationController.name);

  constructor(private readonly consultationService: ConsultationService) {}

  @Get()
  @ApiOperation({ summary: 'List consultation records for a parent record.' })
  @ApiQuery({ name: 'recordType', required: true })
  @ApiQuery({ name: 'recordId', required: true })
  @ApiOkResponse({ type: [ConsultationRecordResponseDto] })
  @hasPermission({
    subject: consultationRecordsPermission.subject,
    actions: ['read'],
  })
  list(
    @Query('recordType') recordType: string,
    @Query('recordId') recordId: string,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.consultationService.listByParent(recordType, recordId, req.user),
      res,
      'Consultation records fetched',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a consultation record on a parent record.' })
  @ApiOkResponse({ type: ConsultationRecordResponseDto })
  @hasPermission({
    subject: consultationRecordsPermission.subject,
    actions: ['create'],
  })
  create(@Body() dto: CreateConsultationRecordDto, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.consultationService.create(dto, req.user),
      res,
      'Consultation record created',
    );
  }

  @Get('types')
  @ApiOperation({ summary: 'List registered consultation parent record types.' })
  @ApiOkResponse({ type: [ConsultationTypeResponseDto] })
  @hasPermission({
    subject: consultationRecordsPermission.subject,
    actions: ['read'],
  })
  types(@Res() res: Response) {
    return formatResponse(
      this.logger,
      Promise.resolve(this.consultationService.listTypes()),
      res,
      'Consultation types fetched',
    );
  }

  @Get('participation-report')
  @ApiOperation({
    summary: 'Report worker participation on tracked record types for a period.',
  })
  @ApiQuery({ name: 'from', required: true })
  @ApiQuery({ name: 'to', required: true })
  @ApiQuery({ name: 'siteId', required: false })
  @ApiOkResponse({ type: ParticipationReportResponseDto })
  @hasPermission({
    subject: consultationRecordsPermission.subject,
    actions: ['read'],
  })
  participationReport(
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('siteId') siteId: string | undefined,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.consultationService.participationReport(
        Number(from),
        Number(to),
        req.user,
        siteId ?? null,
      ),
      res,
      'Participation report generated',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one consultation record.' })
  @ApiOkResponse({ type: ConsultationRecordResponseDto })
  @hasPermission({
    subject: consultationRecordsPermission.subject,
    actions: ['read'],
  })
  findOne(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.consultationService.findOne(id, req.user),
      res,
      'Consultation record fetched',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a consultation record.' })
  @ApiOkResponse({ type: ConsultationRecordResponseDto })
  @hasPermission({
    subject: consultationRecordsPermission.subject,
    actions: ['update'],
  })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateConsultationRecordDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.consultationService.update(id, dto, req.user),
      res,
      'Consultation record updated',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a consultation record.' })
  @hasPermission({
    subject: consultationRecordsPermission.subject,
    actions: ['delete'],
  })
  remove(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.consultationService.remove(id, req.user).then(() => ({ id })),
      res,
      'Consultation record deleted',
    );
  }
}