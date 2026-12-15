import {
  Body,
  Controller,
  Get,
  Logger,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiOkResponse,
  ApiUnauthorizedResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { hasPermission } from '../authentication/permission.decorator';
import { purgePermission } from '../permissions/permissions';
import { formatResponse } from '../util/helper-util';
import {
  CatalogErrorResponseDto,
  UnauthorizedResponseDto,
} from '../authentication/auth.dto';
import { PurgeListQueryDto, PurgeRequestDto } from './dtos';
import { PurgeService } from './purge.service';

@ApiTags('Purge')
@ApiBearerAuth()
@Controller('purge')
export class PurgeController {
  private readonly logger = new Logger(PurgeController.name);

  constructor(private readonly purgeService: PurgeService) {}

  @Get('types')
  @ApiOperation({ summary: 'List purgeable record types.' })
  @ApiOkResponse({ description: 'Purge types' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({ subject: purgePermission.subject, actions: ['read'] })
  async listTypes(@Res() res) {
    return formatResponse(
      this.logger,
      Promise.resolve(this.purgeService.listTypes()),
      res,
      'Purge types',
    );
  }

  @Get('log')
  @ApiOperation({ summary: 'List purge log entries (append-only).' })
  @ApiOkResponse({ description: 'Purge log page' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @hasPermission({ subject: purgePermission.subject, actions: ['read'] })
  async listLog(@Query() query: PurgeListQueryDto, @Res() res) {
    return formatResponse(
      this.logger,
      this.purgeService.listLog(query),
      res,
      'Purge log',
    );
  }

  @Get(':type/deleted')
  @ApiOperation({ summary: 'List soft-deleted rows for one purge type.' })
  @ApiOkResponse({ description: 'Soft-deleted records' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: purgePermission.subject, actions: ['read'] })
  async listDeleted(
    @Param('type') type: string,
    @Query() query: PurgeListQueryDto,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.purgeService.listDeleted(type, query),
      res,
      'Deleted records',
    );
  }

  @Post(':type')
  @ApiOperation({ summary: 'Permanently purge soft-deleted records.' })
  @ApiOkResponse({ description: 'Per-id purge results' })
  @ApiUnauthorizedResponse({ type: UnauthorizedResponseDto })
  @ApiBadRequestResponse({ type: CatalogErrorResponseDto })
  @ApiNotFoundResponse({ type: CatalogErrorResponseDto })
  @hasPermission({ subject: purgePermission.subject, actions: ['delete'] })
  async purge(
    @Param('type') type: string,
    @Body() dto: PurgeRequestDto,
    @Req() req,
    @Res() res,
  ) {
    return formatResponse(
      this.logger,
      this.purgeService.purgeRecords(type, dto.ids, dto.reason, req.user),
      res,
      'Purge results',
    );
  }
}