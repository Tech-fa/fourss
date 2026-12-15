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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { PaginationDto } from '../common/pagination';
import { uploadLimits } from '../common/upload-limits';
import { resolveLocale } from '../common/resolvers/header-locale.resolver';
import { ExportFormatQueryDto } from '../export/export-format-query.dto';
import { exportFilename, exportResponse } from '../export/export-response';
import { exportHttpError } from '../export/export.errors';
import { contractorsPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { ContractorsExportService } from './contractors-export.service';
import { ContractorsService } from './contractors.service';
import {
  ContractorContactResponseDto,
  ContractorListQueryDto,
  ContractorResponseDto,
  CreateContractorContactDto,
  CreateContractorDto,
  SetContractorSitesDto,
  UpdateContractorContactDto,
  UpdateContractorDto,
} from './dtos';

@ApiTags('Contractors')
@ApiBearerAuth()
@Controller('contractors')
export class ContractorsController {
  private readonly logger = new Logger(ContractorsController.name);

  constructor(
    private readonly contractorsService: ContractorsService,
    private readonly contractorsExportService: ContractorsExportService,
  ) {}

  @Get('export')
  @ApiOperation({ summary: 'Export contractors register to Excel.' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['read'],
  })
  async exportContractors(
    @Res() res: Response,
    @Req() req,
    @Query() query: ContractorListQueryDto,
    @Query() formatQuery: ExportFormatQueryDto,
  ) {
    if (formatQuery.format !== 'xlsx') {
      throw new BadRequestException(exportHttpError('EXPORT_003'));
    }
    const buffer = await this.contractorsExportService.exportXlsx(
      query,
      resolveLocale(req.headers?.['x-locale']),
    );
    exportResponse(res, buffer, exportFilename('contractors', 'xlsx'), 'xlsx');
  }

  @Get()
  @ApiOperation({ summary: 'List contractor companies.' })
  @ApiOkResponse({ type: ContractorResponseDto, isArray: true })
  @ApiUnauthorizedResponse()
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['read'],
  })
  async findAll(
    @Res() res,
    @Query() pagination: PaginationDto,
    @Query() query: ContractorListQueryDto,
  ) {
    return formatResponse(
      this.logger,
      this.contractorsService.findAll(pagination, query),
      res,
      'Contractors fetched successfully',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a contractor company.' })
  @ApiOkResponse({ type: ContractorResponseDto })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['create'],
  })
  async create(@Body() dto: CreateContractorDto, @Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.contractorsService.create(dto, req.user.id),
      res,
      'Contractor created successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one contractor with contacts and sites.' })
  @ApiOkResponse({ type: ContractorResponseDto })
  @ApiUnauthorizedResponse()
  @ApiNotFoundResponse()
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['read'],
  })
  async findOne(@Param('id') id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.contractorsService.findOne(id),
      res,
      'Contractor fetched successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a contractor company.' })
  @ApiOkResponse({ type: ContractorResponseDto })
  @ApiUnauthorizedResponse()
  @ApiBadRequestResponse()
  @ApiNotFoundResponse()
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['update'],
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateContractorDto,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.contractorsService.update(id, dto),
      res,
      'Contractor updated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a contractor company.' })
  @ApiUnauthorizedResponse()
  @ApiNotFoundResponse()
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Res() res) {
    return formatResponse(
      this.logger,
      this.contractorsService.remove(id),
      res,
      'Contractor deleted successfully',
    );
  }

  @Post(':id/contacts')
  @ApiOperation({ summary: 'Add a contractor contact.' })
  @ApiOkResponse({ type: ContractorContactResponseDto })
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['update'],
  })
  async createContact(
    @Param('id') id: string,
    @Body() dto: CreateContractorContactDto,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.contractorsService.createContact(id, dto),
      res,
      'Contact created successfully',
    );
  }

  @Put(':id/contacts/:contactId')
  @ApiOperation({ summary: 'Update a contractor contact.' })
  @ApiOkResponse({ type: ContractorContactResponseDto })
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['update'],
  })
  async updateContact(
    @Param('id') id: string,
    @Param('contactId') contactId: string,
    @Body() dto: UpdateContractorContactDto,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.contractorsService.updateContact(id, contactId, dto),
      res,
      'Contact updated successfully',
    );
  }

  @Delete(':id/contacts/:contactId')
  @ApiOperation({ summary: 'Remove a contractor contact.' })
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['update'],
  })
  async removeContact(
    @Param('id') id: string,
    @Param('contactId') contactId: string,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.contractorsService.removeContact(id, contactId),
      res,
      'Contact deleted successfully',
    );
  }

  @Put(':id/sites')
  @ApiOperation({ summary: 'Replace the sites a contractor works at.' })
  @ApiOkResponse({ type: ContractorResponseDto })
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['update'],
  })
  async setSites(
    @Param('id') id: string,
    @Body() dto: SetContractorSitesDto,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.contractorsService.setSites(id, dto),
      res,
      'Contractor sites updated successfully',
    );
  }

  @Post(':id/certificates/:kind/file')
  @ApiOperation({ summary: 'Upload a WSIB, insurance, or COR certificate file.' })
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({ type: ContractorResponseDto })
  @UseInterceptors(FileInterceptor('file', { limits: uploadLimits() }))
  @hasPermission({
    subject: contractorsPermission.subject,
    actions: ['update'],
  })
  async uploadCertificate(
    @Param('id') id: string,
    @Param('kind') kind: string,
    @UploadedFile() file: { buffer?: Buffer; originalname?: string; mimetype?: string } | undefined,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.contractorsService.uploadCertificateFile(
        id,
        kind as 'wsib' | 'insurance' | 'cor',
        file,
      ),
      res,
      'Certificate file uploaded successfully',
    );
  }
}