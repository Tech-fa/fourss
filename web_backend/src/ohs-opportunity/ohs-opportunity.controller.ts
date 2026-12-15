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
import type { Response } from 'express';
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
import { ohsOpportunitiesPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CatalogErrorResponseDto,
  CreateOhsOpportunityDto,
  OhsOpportunityIdResponseDto,
  OhsOpportunityListQueryDto,
  OhsOpportunityListResponseDto,
  OhsOpportunityResponseDto,
  UpdateOhsOpportunityDto,
  UpdateOhsOpportunityStatusDto,
} from './dtos';
import { OhsOpportunityService } from './ohs-opportunity.service';

@ApiTags('OH&S opportunities')
@ApiBearerAuth()
@Controller('ohs-opportunities')
export class OhsOpportunityController {
  private readonly logger = new Logger(OhsOpportunityController.name);

  constructor(private readonly opportunities: OhsOpportunityService) {}

  @Get()
  @ApiOperation({ summary: 'List OH&S opportunities with search and filters.' })
  @ApiOkResponse({ type: OhsOpportunityListResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({
    subject: ohsOpportunitiesPermission.subject,
    actions: ['read'],
  })
  async findAll(
    @Query() pagination: PaginationDto,
    @Query() filter: OhsOpportunityListQueryDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.opportunities.findAll(req.user, pagination, filter),
      res,
      'OH&S opportunities',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one OH&S opportunity by id.' })
  @ApiOkResponse({ type: OhsOpportunityResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsOpportunitiesPermission.subject,
    actions: ['read'],
  })
  async findOne(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.opportunities.findOne(id, req.user),
      res,
      'OH&S opportunity',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create an OH&S opportunity.' })
  @ApiOkResponse({ type: OhsOpportunityResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsOpportunitiesPermission.subject,
    actions: ['create'],
  })
  async create(@Body() dto: CreateOhsOpportunityDto, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.opportunities.create(dto, req.user),
      res,
      'OH&S opportunity created',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an OH&S opportunity.' })
  @ApiOkResponse({ type: OhsOpportunityResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsOpportunitiesPermission.subject,
    actions: ['update'],
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateOhsOpportunityDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.opportunities.update(id, dto, req.user),
      res,
      'OH&S opportunity updated',
    );
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Change OH&S opportunity status.' })
  @ApiOkResponse({ type: OhsOpportunityIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsOpportunitiesPermission.subject,
    actions: ['update'],
  })
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOhsOpportunityStatusDto,
    @Req() req,
    @Res() res: Response,
  ) {
    return formatResponse(
      this.logger,
      this.opportunities.updateStatus(id, dto, req.user),
      res,
      'OH&S opportunity status updated',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an OH&S opportunity.' })
  @ApiOkResponse({ type: OhsOpportunityIdResponseDto })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({
    subject: ohsOpportunitiesPermission.subject,
    actions: ['delete'],
  })
  async remove(@Param('id') id: string, @Req() req, @Res() res: Response) {
    return formatResponse(
      this.logger,
      this.opportunities.remove(id, req.user),
      res,
      'OH&S opportunity deleted',
    );
  }
}