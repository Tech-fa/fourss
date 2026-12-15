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
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JobRolesService } from './job-roles.service';
import { hasPermission } from '../authentication/permission.decorator';
import { jobRolesPermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CreateJobRoleDto,
  JobRoleListQueryDto,
  UpdateJobRoleDto,
} from './dtos';

@ApiTags('Job roles')
@ApiBearerAuth()
@Controller('job-roles')
export class JobRolesController {
  private readonly logger = new Logger(JobRolesController.name);

  constructor(private readonly jobRolesService: JobRolesService) {}

  @Get()
  @ApiOperation({ summary: 'List job roles.' })
  @hasPermission({ subject: jobRolesPermission.subject, actions: ['read'] })
  async findAll(@Res() res, @Query() query: JobRoleListQueryDto) {
    return formatResponse(
      this.logger,
      this.jobRolesService.findAll(query),
      res,
      'Job roles fetched successfully',
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a job role.' })
  @hasPermission({ subject: jobRolesPermission.subject, actions: ['create'] })
  async create(@Res() res, @Body() dto: CreateJobRoleDto) {
    return formatResponse(
      this.logger,
      this.jobRolesService.create(dto),
      res,
      'Job role created successfully',
    );
  }

  @Get(':id/people')
  @ApiOperation({ summary: 'List people assigned to a job role.' })
  @hasPermission({ subject: jobRolesPermission.subject, actions: ['read'] })
  async findPeople(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.jobRolesService.findPeople(id),
      res,
      'People fetched successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one job role.' })
  @hasPermission({ subject: jobRolesPermission.subject, actions: ['read'] })
  async findOne(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.jobRolesService.findOne(id),
      res,
      'Job role fetched successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a job role.' })
  @hasPermission({ subject: jobRolesPermission.subject, actions: ['update'] })
  async update(
    @Res() res,
    @Param('id') id: string,
    @Body() dto: UpdateJobRoleDto,
  ) {
    return formatResponse(
      this.logger,
      this.jobRolesService.update(id, dto),
      res,
      'Job role updated successfully',
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a job role.' })
  @hasPermission({ subject: jobRolesPermission.subject, actions: ['delete'] })
  async remove(@Res() res, @Param('id') id: string) {
    return formatResponse(
      this.logger,
      this.jobRolesService.remove(id),
      res,
      'Job role deleted successfully',
    );
  }
}