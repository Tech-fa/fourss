import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Logger,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { hasPermission } from '../authentication/permission.decorator';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import { importsPermission, PermissionEnum } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { IMPORT_MAX_BYTES } from './csv-parse';
import { CsvImportService } from './csv-import.service';
import { importHttpError } from './imports.errors';
import {
  ImportBatchResponseDto,
  ImportCommitResultDto,
  ImportKindsResponseDto,
} from './dtos';

@ApiTags('Imports')
@ApiBearerAuth()
@Controller('imports')
export class ImportsController {
  private readonly logger = new Logger(ImportsController.name);

  constructor(private readonly csvImportService: CsvImportService) {}

  @Get('kinds')
  @ApiOperation({ summary: 'List registered CSV import kinds.' })
  @ApiOkResponse({ type: ImportKindsResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: importsPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async listKinds(@Res() res: Response) {
    return formatResponse(
      this.logger,
      Promise.resolve(this.csvImportService.listKinds()),
      res,
      'Import kinds',
    );
  }

  @Get('batches/:id')
  @ApiOperation({ summary: 'Get one import preview batch by id.' })
  @ApiOkResponse({ type: ImportBatchResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: importsPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async getBatch(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.csvImportService.getBatch(id, req.user),
      res,
      'Import batch',
    );
  }

  @Post('batches/:id/commit')
  @ApiOperation({ summary: 'Commit a clean import preview (all rows or none).' })
  @ApiOkResponse({ type: ImportCommitResultDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: importsPermission.subject,
    actions: [PermissionEnum.CREATE],
  })
  async commitBatch(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.csvImportService.commit(id, req.user),
      res,
      'Import committed',
    );
  }

  @Delete('batches/:id')
  @ApiOperation({ summary: 'Discard an import preview batch.' })
  @ApiOkResponse({ description: 'Batch discarded' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: importsPermission.subject,
    actions: [PermissionEnum.CREATE],
  })
  async discardBatch(
    @Param('id') id: string,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.csvImportService.discard(id, req.user),
      res,
      'Import batch discarded',
    );
  }

  @Get(':kind/template')
  @ApiOperation({ summary: 'Download a CSV template for an import kind.' })
  @ApiOkResponse({ description: 'CSV template with header and example row' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: importsPermission.subject,
    actions: [PermissionEnum.READ],
  })
  async template(
    @Param('kind') kind: string,
    @Req() req,
    @Res() res: Response,
  ) {
    const def = this.csvImportService.listKinds().kinds.find((k) => k.kind === kind);
    if (!def) {
      throw new NotFoundException(importHttpError('IMPORT_001'));
    }
    await this.csvImportService.assertKindPermission(req.user, def, 'read');
    const { fileName, csv } = this.csvImportService.buildTemplate(kind);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fileName}"`,
    );
    res.send(csv);
  }

  @Post(':kind/preview')
  @ApiOperation({ summary: 'Upload a CSV file and store a row-level preview.' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOkResponse({ type: ImportBatchResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: IMPORT_MAX_BYTES } }),
  )
  @hasPermission({
    subject: importsPermission.subject,
    actions: [PermissionEnum.CREATE],
  })
  async preview(
    @Param('kind') kind: string,
    @UploadedFile() file: { buffer?: Buffer; originalname?: string; mimetype?: string },
    @Req() req,
    @Res() res: Response,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException(importHttpError('IMPORT_006'));
    }
    return formatResponse(
      this.logger,
      this.csvImportService.preview(
        kind,
        {
          buffer: file.buffer,
          originalname: file.originalname ?? 'import.csv',
          mimetype: file.mimetype,
        },
        req.user,
      ),
      res,
      'Import preview',
    );
  }
}