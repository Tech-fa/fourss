import { Body, Controller, Get, Logger, Put, Req, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { ohsScopePermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import { UpdateOhsScopeDto } from './dtos';
import { ScopeService } from './scope.service';

@ApiTags('Organization')
@ApiBearerAuth()
@Controller('organization/scope')
export class ScopeController {
  private readonly logger = new Logger(ScopeController.name);

  constructor(private readonly scopeService: ScopeService) {}

  @Get()
  @ApiOperation({ summary: 'Get OH&S management system scope' })
  @hasPermission({
    subject: ohsScopePermission.subject,
    actions: ['read'],
  })
  async getScope(@Res() res, @Req() req) {
    return formatResponse(
      this.logger,
      this.scopeService.getScope(req.user),
      res,
      'OH&S scope fetched successfully',
    );
  }

  @Put()
  @ApiOperation({ summary: 'Update OH&S management system scope' })
  @hasPermission({
    subject: ohsScopePermission.subject,
    actions: ['update'],
  })
  async updateScope(
    @Body() dto: UpdateOhsScopeDto,
    @Res() res,
    @Req() req,
  ) {
    return formatResponse(
      this.logger,
      this.scopeService.updateScope(dto, req.user),
      res,
      'OH&S scope updated successfully',
    );
  }
}