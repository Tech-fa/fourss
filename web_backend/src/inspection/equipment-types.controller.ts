import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { equipmentTypesPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CatalogErrorResponseDto,
  CreateEquipmentTypeDto,
  EquipmentTypeResponseDto,
  OkResponseDto,
  UpdateEquipmentTypeDto,
} from './dtos';
import { InspectionTemplateService } from './inspection-template.service';

@ApiTags('Inspection equipment types')
@ApiBearerAuth()
@Controller('inspections/equipment-types')
export class EquipmentTypesController {
  private readonly logger = new Logger(EquipmentTypesController.name);

  constructor(private readonly templates: InspectionTemplateService) {}

  @Get()
  @ApiOperation({ summary: 'List equipment types for inspections.' })
  @ApiOkResponse({ type: EquipmentTypeResponseDto, isArray: true })
  @hasPermission({
    subject: equipmentTypesPermission.subject,
    actions: ['read'],
  })
  async list(@Res() res: Response) {
    return formatResponse(
      this.logger,
      this.templates.listEquipmentTypes(),
      res,
      'Equipment types',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create an equipment type.' })
  @ApiOkResponse({ type: EquipmentTypeResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: equipmentTypesPermission.subject,
    actions: ['create'],
  })
  async create(@Body() dto: CreateEquipmentTypeDto, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.templates.createEquipmentType(dto),
      res,
      'Equipment type created',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one equipment type.' })
  @ApiOkResponse({ type: EquipmentTypeResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: equipmentTypesPermission.subject,
    actions: ['read'],
  })
  async getOne(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.templates.getEquipmentType(id),
      res,
      'Equipment type',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an equipment type.' })
  @ApiOkResponse({ type: EquipmentTypeResponseDto })
  @hasPermission({
    subject: equipmentTypesPermission.subject,
    actions: ['update'],
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateEquipmentTypeDto,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.templates.updateEquipmentType(id, dto),
      res,
      'Equipment type updated',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete an equipment type.' })
  @ApiOkResponse({ type: OkResponseDto })
  @hasPermission({
    subject: equipmentTypesPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.templates.deleteEquipmentType(id).then(() => ({ ok: true })),
      res,
      'Equipment type deleted',
    );
  }
}