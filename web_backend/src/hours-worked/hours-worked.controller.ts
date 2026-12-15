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
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { PaginationDto } from '../common/pagination';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { ExportFormatQueryDto } from '../export/export-format-query.dto';
import {
  exportFilename,
  exportResponse,
} from '../export/export-response';
import { exportHttpError } from '../export/export.errors';
import { hoursWorkedPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CreateHoursWorkedDto,
  HoursWorkedListQueryDto,
  HoursWorkedResponseDto,
  HoursWorkedSummaryDto,
  UpdateHoursWorkedDto,
} from './dtos';
import { HoursWorkedExportService } from './hours-worked-export.service';
import { HoursWorkedService } from './hours-worked.service';

@ApiTags('Hours worked')
@ApiBearerAuth()
@Controller('hours-worked')
export class HoursWorkedController {
  private readonly logger = new Logger(HoursWorkedController.name);

  constructor(
    private readonly hoursWorkedService: HoursWorkedService,
    private readonly hoursWorkedExportService: HoursWorkedExportService,
  ) {}

  @Get('export')
  @ApiOperation({ summary: 'Export hours worked entries to Excel.' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @ApiQuery({ name: 'format', enum: ['xlsx'], required: true })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: hoursWorkedPermission.subject,
    actions: ['read'],
  })
  async exportHoursWorked(
    @Res() res: Response,
    @Req() req,
    @Query() query: HoursWorkedListQueryDto,
    @Query() formatQuery: ExportFormatQueryDto,
  ) {
    if (formatQuery.format !== 'xlsx') {
      throw new BadRequestException(exportHttpError('EXPORT_003'));
    }
    const buffer = await this.hoursWorkedExportService.exportXlsx(
      query,
      resolveLocale(req.headers?.['x-locale']),
    );
    exportResponse(
      res,
      buffer,
      exportFilename('hours-worked', 'xlsx'),
      'xlsx',
    );
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Summarize employee and contractor hours by site and month.',
  })
  @ApiOkResponse({ type: HoursWorkedSummaryDto })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: hoursWorkedPermission.subject,
    actions: ['read'],
  })
  async summary(
    @Res() res,
    @Req() req,
    @Query() query: HoursWorkedListQueryDto,
  ) {
    const siteIds = query.siteId ? [query.siteId] : undefined;
    return formatResponse(
      this.logger,
      this.hoursWorkedService.totals({
        siteIds,
        from: query.from,
        to: query.to,
      }),
      res,
      'Hours worked summary fetched successfully',
    );
  }

  @Get()
  @ApiOperation({ summary: 'List hours worked entries for a month range.' })
  @ApiOkResponse({ type: HoursWorkedResponseDto, isArray: true })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: hoursWorkedPermission.subject,
    actions: ['read'],
  })
  async findAll(
    @Res() res,
    @Req() req,
    @Query() pagination: PaginationDto,
    @Query() query: HoursWorkedListQueryDto,
  ) {
    return formatResponse(
      this.logger,
      this.hoursWorkedService.findAll(req.user, pagination, query),
      res,
      'Hours worked entries fetched successfully',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Record hours worked for one site and month.' })
  @ApiOkResponse({ type: HoursWorkedResponseDto })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: hoursWorkedPermission.subject,
    actions: ['create'],
  })
  async create(@Body() dto: CreateHoursWorkedDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.hoursWorkedService.create(dto, req.user),
      res,
      'Hours worked entry created successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update hours worked for one site and month.' })
  @ApiOkResponse({ type: HoursWorkedResponseDto })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @hasPermission({
    subject: hoursWorkedPermission.subject,
    actions: ['update'],
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateHoursWorkedDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hoursWorkedService.update(id, dto, req.user),
      res,
      'Hours worked entry updated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete hours worked for one site and month.' })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @hasPermission({
    subject: hoursWorkedPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.hoursWorkedService.softDelete(id, req.user).then(() => ({
        id,
        deleted: true,
      })),
      res,
      'Hours worked entry deleted successfully',
    );
  }
}