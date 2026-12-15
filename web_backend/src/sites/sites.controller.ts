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
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SitesService } from './sites.service';
import { hasPermission } from '../authentication/permission.decorator';
import { sitesPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CreateSiteAreaDto,
  CreateSiteDto,
  SiteListQueryDto,
  UpdateSiteAreaDto,
  UpdateSiteDto,
} from './dtos';

@ApiTags('Sites')
@ApiBearerAuth()
@Controller('sites')
export class SitesController {
  private readonly logger = new Logger(SitesController.name);

  constructor(private readonly sitesService: SitesService) {}

  @Get('options')
  @ApiOperation({ summary: 'List active sites and areas for selects.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['read'] })
  async findOptions(@Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.sitesService.findOptions(),
      res,
      'Site options fetched successfully',
    );
  }

  @Get()
  @ApiOperation({ summary: 'List sites with search, type, and active filters.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['read'] })
  async findAll(@Res() res, @Req() req, @Query() query: SiteListQueryDto) {
    return formatResponse(
      this.logger,
      this.sitesService.findAll(query),
      res,
      'Sites fetched successfully',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a site.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['create'] })
  async create(@Res() res, @Req() req, @Body() dto: CreateSiteDto) {
    return formatResponse(
      this.logger,
      this.sitesService.create(dto, req.user),
      res,
      'Site created successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one site with its areas.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['read'] })
  async findOne(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.sitesService.findOne(id),
      res,
      'Site fetched successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a site.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['update'] })
  async update(
    @Res() res,
    @Param('id') id: string,
    @Body() dto: UpdateSiteDto,
  ) {
    return formatResponse(
      this.logger,
      this.sitesService.update(id, dto),
      res,
      'Site updated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a site.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['delete'] })
  async remove(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.sitesService.remove(id),
      res,
      'Site deleted successfully',
    );
  }

  @Post(':id/areas')
  @ApiOperation({ summary: 'Create an area under a site.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['update'] })
  async createArea(
    @Res() res,
    @Param('id') id: string,
    @Body() dto: CreateSiteAreaDto,
  ) {
    return formatResponse(
      this.logger,
      this.sitesService.createArea(id, dto),
      res,
      'Site area created successfully',
    );
  }

  @Put(':id/areas/:areaId')
  @ApiOperation({ summary: 'Update a site area.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['update'] })
  async updateArea(
    @Res() res,
    @Param('id') id: string,
    @Param('areaId') areaId: string,
    @Body() dto: UpdateSiteAreaDto,
  ) {
    return formatResponse(
      this.logger,
      this.sitesService.updateArea(id, areaId, dto),
      res,
      'Site area updated successfully',
    );
  }

  @Delete(':id/areas/:areaId')
  @ApiOperation({ summary: 'Soft-delete a site area.' })
  @hasPermission({ subject: sitesPermission.subject, actions: ['update'] })
  async removeArea(
    @Res() res,
    @Param('id') id: string,
    @Param('areaId') areaId: string,
  ) {
    return formatResponse(
      this.logger,
      this.sitesService.removeArea(id, areaId),
      res,
      'Site area deleted successfully',
    );
  }
}