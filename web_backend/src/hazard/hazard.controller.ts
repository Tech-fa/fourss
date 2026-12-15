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
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { HazardService } from './hazard.service';
import { HazardExportService } from './hazard-export.service';
import { ExportFormatQueryDto } from '../export/export-format-query.dto';
import {
  exportFilename,
  exportResponse,
} from '../export/export-response';
import { exportHttpError } from '../export/export.errors';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { hasPermission } from '../authentication/permission.decorator';
import {
  hazardTypePermission,
  hazardsPermission,
} from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { PaginationDto } from '../common/pagination';
import {
  CreateHazardDto,
  CreateHazardTypeDto,
  HazardFilterDto,
  UpdateHazardDto,
  UpdateHazardTypeDto,
} from './dtos';

@ApiTags('Hazards')
@ApiBearerAuth()
@Controller('hazards')
export class HazardController {
  private readonly logger = new Logger(HazardController.name);

  constructor(
    private readonly hazardService: HazardService,
    private readonly hazardExportService: HazardExportService,
  ) {}

  @Post('types')
  @ApiOperation({ summary: 'Create a custom hazard type' })
  @hasPermission({
    subject: hazardTypePermission.subject,
    actions: ['create'],
  })
  async createHazardType(
    @Body() dto: CreateHazardTypeDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.createHazardType(dto, req.user),
      res,
      'Hazard type created successfully',
    );
  }

  @Get('types')
  @hasPermission({
    subject: hazardTypePermission.subject,
    actions: ['read'],
  })
  @ApiOperation({ summary: 'List hazard types (optional nested tree)' })
  @ApiQuery({ name: 'tree', required: false, type: Boolean })
  async findAllHazardTypes(
    @Res() res,
    @Req() req,
    @Query() paginationDto: PaginationDto,
    @Query('tree') tree?: string,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.findAllHazardTypes(req.user, paginationDto, {
        tree: tree === 'true' || tree === '1',
      }),
      res,
      'Hazard types fetched successfully',
    );
  }

  @Get('types/:id')
  @hasPermission({
    subject: hazardTypePermission.subject,
    actions: ['read'],
  })
  async findOneHazardType(
    @Param('id') id: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.findOneHazardType(id, req.user),
      res,
      'Hazard type fetched successfully',
    );
  }

  @Put('types/:id')
  @hasPermission({
    subject: hazardTypePermission.subject,
    actions: ['update'],
  })
  async updateHazardType(
    @Param('id') id: string,
    @Body() dto: UpdateHazardTypeDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.updateHazardType(id, dto, req.user),
      res,
      'Hazard type updated successfully',
    );
  }

  @Delete('types/:id')
  @hasPermission({
    subject: hazardTypePermission.subject,
    actions: ['delete'],
  })
  async deleteHazardType(
    @Param('id') id: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.deleteHazardType(id, req.user),
      res,
      'Hazard type deleted successfully',
    );
  }

  @Post()
  @hasPermission({
    subject: hazardsPermission.subject,
    actions: ['create'],
  })
  async createHazard(
    @Body() dto: CreateHazardDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.createHazard(dto, req.user),
      res,
      'Hazard created successfully',
    );
  }

  @Get('export')
  @ApiOperation({ summary: 'Export the hazard register to Excel.' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @ApiQuery({ name: 'format', enum: ['xlsx'], required: true })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: hazardsPermission.subject,
    actions: ['read'],
  })
  async exportHazards(
    @Res() res: Response,
    @Req() req,
    @Query() filter: HazardFilterDto,
    @Query() formatQuery: ExportFormatQueryDto,
  ) {
    if (formatQuery.format !== 'xlsx') {
      throw new BadRequestException(exportHttpError('EXPORT_003'));
    }
    const buffer = await this.hazardExportService.exportRegisterXlsx(
      req.user,
      filter,
      resolveLocale(req.headers?.['x-locale']),
    );
    exportResponse(res, buffer, exportFilename('hazards', 'xlsx'), 'xlsx');
  }

  @Get()
  @ApiOperation({ summary: 'List hazards.' })
  @hasPermission({
    subject: hazardsPermission.subject,
    actions: ['read'],
  })
  async findAllHazards(
    @Res() res,
    @Req() req,
    @Query() paginationDto: PaginationDto,
    @Query() filter: HazardFilterDto,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.findAllHazards(req.user, paginationDto, filter),
      res,
      'Hazards fetched successfully',
    );
  }

  @Get(':id')
  @hasPermission({
    subject: hazardsPermission.subject,
    actions: ['read'],
  })
  async findOneHazard(
    @Param('id') id: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.findOneHazard(id, req.user),
      res,
      'Hazard fetched successfully',
    );
  }

  @Put(':id')
  @hasPermission({
    subject: hazardsPermission.subject,
    actions: ['update'],
  })
  async updateHazard(
    @Param('id') id: string,
    @Body() dto: UpdateHazardDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.updateHazard(id, dto, req.user),
      res,
      'Hazard updated successfully',
    );
  }

  @Delete(':id')
  @hasPermission({
    subject: hazardsPermission.subject,
    actions: ['delete'],
  })
  async deleteHazard(
    @Param('id') id: string,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.hazardService.deleteHazard(id, req.user),
      res,
      'Hazard deleted successfully',
    );
  }
}