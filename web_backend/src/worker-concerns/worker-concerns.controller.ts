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
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { hasPermission } from '../authentication/permission.decorator';
import {
  workerConcernSettingsPermission,
  workerConcernsPermission,
} from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { PaginationDto } from '../common/pagination';
import { uploadLimits } from '../common/upload-limits';
import { UnauthorizedResponseDto } from '../authentication/auth.dto';
import { WorkerConcernsService } from './worker-concerns.service';
import {
  CatalogErrorResponseDto,
  CreateWorkerConcernDto,
  CreateWorkerConcernResultDto,
  TrackWorkerConcernDto,
  TrackWorkerConcernResultDto,
  UpdateWorkerConcernDto,
  WorkerConcernDetailDto,
  WorkerConcernIdResponseDto,
  WorkerConcernListQueryDto,
  WorkerConcernListResponseDto,
  WorkerConcernMyListResponseDto,
  WorkerConcernResponseDto,
  WorkerConcernSettingsDto,
  WorkerConcernSettingsResponseDto,
  WorkerConcernStatusDto,
} from './dtos';

@ApiTags('Worker concerns')
@ApiBearerAuth()
@Controller('worker-concerns')
export class WorkerConcernsController {
  private readonly logger = new Logger(WorkerConcernsController.name);

  constructor(private readonly concerns: WorkerConcernsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a suggestion or concern (self-service).' })
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiBody({ type: CreateWorkerConcernDto })
  @ApiOkResponse({ type: CreateWorkerConcernResultDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @UseInterceptors(AnyFilesInterceptor({ limits: uploadLimits() }))
  async create(
    @Body() dto: CreateWorkerConcernDto,
    @UploadedFiles() files: Array<{ fieldname?: string; buffer: Buffer; originalname?: string; mimetype?: string }> | undefined,
    @Req() req,
    @Res() res: Response,
  ) {
    const photos =
      files?.filter((f) => !f.fieldname || f.fieldname === 'photos') ?? [];
    return formatResponse(
      this.logger,
      this.concerns.create(dto, req.user, photos),
      res,
      dto.anonymous ? 'Anonymous concern submitted' : 'Concern submitted',
    );
  }

  @Get('my')
  @ApiOperation({ summary: 'List the caller’s named submissions (self-service).' })
  @ApiOkResponse({ type: WorkerConcernMyListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  async listMy(@Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.concerns.listMy(req.user),
      res,
      'My worker concerns',
    );
  }

  @Post('track')
  @ApiOperation({ summary: 'Track an anonymous submission by code (self-service).' })
  @ApiBody({ type: TrackWorkerConcernDto })
  @ApiOkResponse({ type: TrackWorkerConcernResultDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  async track(@Body() dto: TrackWorkerConcernDto, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.concerns.track(dto, req.user),
      res,
      'Track worker concern',
    );
  }

  @Get()
  @ApiOperation({ summary: 'Handler list with filters and status counts.' })
  @ApiOkResponse({ type: WorkerConcernListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: workerConcernsPermission.subject,
    actions: ['read'],
  })
  async list(
    @Query() pagination: PaginationDto,
    @Query() filter: WorkerConcernListQueryDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.concerns.listForHandlers(req.user, pagination, filter),
      res,
      'List worker concerns',
    );
  }

  @Get('settings')
  @ApiOperation({ summary: 'Read handling team settings.' })
  @ApiOkResponse({ type: WorkerConcernSettingsResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: workerConcernSettingsPermission.subject,
    actions: ['read'],
  })
  async getSettings(@Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.concerns.getSettings(req.user),
      res,
      'Worker concern settings',
    );
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update handling team settings.' })
  @ApiBody({ type: WorkerConcernSettingsDto })
  @ApiOkResponse({ type: WorkerConcernSettingsResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: workerConcernSettingsPermission.subject,
    actions: ['update'],
  })
  async updateSettings(
    @Body() dto: WorkerConcernSettingsDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.concerns.updateSettings(dto, req.user),
      res,
      'Worker concern settings updated',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Handler detail for one concern.' })
  @ApiOkResponse({ type: WorkerConcernDetailDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: workerConcernsPermission.subject,
    actions: ['read'],
  })
  async detail(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.concerns.getDetail(id, req.user),
      res,
      'Worker concern detail',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update assignee or site on a concern.' })
  @ApiBody({ type: UpdateWorkerConcernDto })
  @ApiOkResponse({ type: WorkerConcernIdResponseDto })
  @hasPermission({
    subject: workerConcernsPermission.subject,
    actions: ['update'],
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateWorkerConcernDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.concerns.updateConcern(id, dto, req.user),
      res,
      'Worker concern updated',
    );
  }

  @Post(':id/status')
  @ApiOperation({ summary: 'Change handler workflow status.' })
  @ApiBody({ type: WorkerConcernStatusDto })
  @ApiOkResponse({ type: WorkerConcernIdResponseDto })
  @hasPermission({
    subject: workerConcernsPermission.subject,
    actions: ['update'],
  })
  async setStatus(
    @Param('id') id: string,
    @Body() dto: WorkerConcernStatusDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.concerns.setStatus(id, dto, req.user),
      res,
      'Worker concern status updated',
    );
  }

  @Put(':id/response')
  @ApiOperation({ summary: 'Save the response shown to the submitter.' })
  @ApiBody({ type: WorkerConcernResponseDto })
  @ApiOkResponse({ type: WorkerConcernIdResponseDto })
  @hasPermission({
    subject: workerConcernsPermission.subject,
    actions: ['update'],
  })
  async setResponse(
    @Param('id') id: string,
    @Body() dto: WorkerConcernResponseDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.concerns.setResponse(id, dto, req.user),
      res,
      'Worker concern response saved',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a concern.' })
  @ApiOkResponse({ type: WorkerConcernIdResponseDto })
  @hasPermission({
    subject: workerConcernsPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.concerns.deleteConcern(id, req.user),
      res,
      'Worker concern deleted',
    );
  }
}